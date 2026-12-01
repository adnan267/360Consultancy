import { z } from "zod";
import { safepayConfig, servicesEnabled, siteUrl } from "./env";
import { notifyAdmins, sendPlainEmail } from "./email";
import { createCheckoutSession, fetchTrackerOutcome } from "./payments/safepay";
import { formatPkr } from "./pricing";
import { generateOrderReference, ORDER_REF_PATTERN } from "./reference";
import { DuplicateReferenceError } from "./repo/types";
import { getRepo, isDatabaseConfigured } from "./repo";
import type { Order, OrderItem, Service } from "./types";
import { site } from "./site";

export type Result<T> = ({ ok: true } & T) | { ok: false; status: number; error: string; fields?: Record<string, string[]> };
const fail = (status: number, error: string, fields?: Record<string, string[]>) => ({ ok: false as const, status, error, fields });

export const MAX_CART_ITEMS = 10;

/** A service can go in the cart only if it is active and has a fixed (not "from") price. */
export function isPurchasable(s: Service): boolean {
  return s.is_active && s.fee_pkr > 0 && !s.fee_is_starting_price;
}

/**
 * Checkout payload. strictObject: unknown keys (e.g. a browser-supplied "price" or "total") are rejected,
 * so prices always come from the services table on the server.
 */
export const checkoutSchema = z.strictObject({
  items: z.array(z.string().regex(/^[a-z0-9-]{1,60}$/)).min(1, "Your cart is empty").max(MAX_CART_ITEMS),
  fullName: z.string().trim().min(2, "Please enter your full name").max(100),
  email: z.email("Please enter a valid email").max(254).transform((v) => v.toLowerCase()),
  phone: z.string().trim().regex(/^\+?[0-9\s\-()]{7,20}$/, "Please enter a valid phone / WhatsApp number"),
  city: z.string().trim().min(2, "Please enter your city").max(80),
  destination: z.string().trim().max(80).default(""),
  notes: z.string().trim().max(1000, "Please keep notes under 1000 characters").default(""),
  acceptTerms: z.literal(true, { error: "Please accept the Terms & Conditions, Refund and Service Delivery policies" }),
  /** Honeypot — real users never fill this in. */
  website: z.string().max(200).optional().default(""),
});

export async function createCheckoutOrder(input: unknown, ctx: { ip: string }): Promise<Result<{ reference: string; url: string }>> {
  if (!servicesEnabled()) return fail(403, "Online orders are not open yet.");
  if (!safepayConfig()) return fail(503, "Online payment is not available right now. Please contact us on WhatsApp.");
  if (!isDatabaseConfigured()) return fail(503, "Ordering is temporarily unavailable. Please try again later.");
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors as Record<string, string[]>;
    return fail(422, "Please check the highlighted fields.", fields);
  }
  const v = parsed.data;
  if (v.website) return fail(422, "Please check the highlighted fields.");

  const repo = getRepo();
  if (!(await repo.hitRateLimit(`checkout:ip:${ctx.ip}`, 10, 3600))) return fail(429, "Too many attempts. Please try again later.");
  if (!(await repo.hitRateLimit(`checkout:email:${v.email}`, 6, 3600))) return fail(429, "Too many attempts. Please try again later.");

  // Prices come from the database only.
  const services = await repo.listServices({ activeOnly: true });
  const unique = [...new Set(v.items)];
  const items: OrderItem[] = [];
  for (const slug of unique) {
    const s = services.find((x) => x.slug === slug);
    if (!s || !isPurchasable(s)) return fail(422, "One of the services in your cart is no longer available. Please review your cart.");
    items.push({ slug: s.slug, title: s.title, fee_pkr: s.fee_pkr });
  }
  const total = items.reduce((n, i) => n + i.fee_pkr, 0);
  if (total <= 0) return fail(422, "Your cart is empty");

  const cfg = safepayConfig()!;
  let order: Order | null = null;
  for (let attempt = 0; attempt < 3 && !order; attempt++) {
    try {
      order = await repo.insertOrder({
        reference: generateOrderReference(),
        full_name: v.fullName,
        email: v.email,
        phone: v.phone,
        city: v.city,
        destination: v.destination,
        notes: v.notes,
        items,
        total_pkr: total,
        provider_env: cfg.env,
        terms_accepted_at: new Date().toISOString(),
      });
    } catch (e) {
      if (!(e instanceof DuplicateReferenceError)) throw e;
    }
  }
  if (!order) return fail(500, "Something went wrong. Please try again.");

  const base = siteUrl();
  const session = await createCheckoutSession({
    orderReference: order.reference,
    amountPkr: total,
    redirectUrl: `${base}/checkout/complete?order=${order.reference}`,
    cancelUrl: `${base}/checkout/cancelled?order=${order.reference}`,
  });
  if ("error" in session) {
    await repo.updateOrder(order.id, { status: "failed" });
    return fail(502, session.error);
  }
  await repo.updateOrder(order.id, { tracker: session.tracker });
  return { ok: true, reference: order.reference, url: session.url };
}

export async function getOrder(reference: string): Promise<Order | null> {
  if (!ORDER_REF_PATTERN.test(reference) || !isDatabaseConfigured()) return null;
  return getRepo().getOrderByReference(reference);
}

/**
 * Confirms an order with Safepay (server-to-server). Idempotent: an order already marked paid is returned
 * unchanged and emails are sent only on the transition to paid.
 */
export async function confirmOrderPayment(order: Order): Promise<Order> {
  if (order.status !== "pending" || !order.tracker) return order;
  const outcome = await fetchTrackerOutcome(order.tracker, order.total_pkr);
  const repo = getRepo();
  if (outcome.state === "paid") {
    const fresh = await repo.getOrderByReference(order.reference);
    if (!fresh || fresh.status === "paid" || fresh.status === "refunded") return fresh ?? order;
    const updated = (await repo.updateOrder(order.id, { status: "paid", paid_at: new Date().toISOString(), provider_ref: outcome.reference })) ?? order;
    await sendOrderEmails(updated);
    return updated;
  }
  if (outcome.state === "failed") return (await repo.updateOrder(order.id, { status: "failed" })) ?? order;
  return order;
}

export async function markOrderCancelled(order: Order): Promise<Order> {
  if (order.status !== "pending") return order;
  // The shopper pressed cancel, but double-check Safepay first in case the payment went through.
  const checked = await confirmOrderPayment(order);
  if (checked.status !== "pending") return checked;
  return (await getRepo().updateOrder(order.id, { status: "cancelled" })) ?? order;
}

/** Webhook entry: the body is only used to find the tracker; the outcome is fetched from Safepay. */
export async function applySafepayWebhook(tracker: string): Promise<"ignored" | "unchanged" | Order["status"]> {
  const order = await getRepo().getOrderByTracker(tracker);
  if (!order) return "ignored";
  if (order.status === "paid" || order.status === "refunded") return "unchanged";
  // A failed/cancelled order may still be paid later in the same tracker session.
  const reopened = order.status === "pending" ? order : { ...order, status: "pending" as const };
  const updated = await confirmOrderPayment(reopened);
  return updated.status;
}

function lines(order: Order) {
  return order.items.map((i) => `  • ${i.title} — ${formatPkr(i.fee_pkr)}`).join("\n");
}

async function sendOrderEmails(order: Order) {
  const text = `Dear ${order.full_name},

Thank you — your payment to ${site.name} was successful.

Order reference: ${order.reference}
${lines(order)}
Total paid: ${formatPkr(order.total_pkr)} (via Safepay${order.provider_ref ? `, ref ${order.provider_ref}` : ""})

What happens next
1. A consultant will contact you on ${order.phone} (WhatsApp/phone) or by email within 1 business day to schedule your service.
2. Delivery timelines for each service are listed in our Service Delivery Policy: ${siteUrl()}/service-delivery-policy
3. Need to cancel or change something? See ${siteUrl()}/refund-policy or reply to this email.

Order details: ${siteUrl()}/checkout/complete?order=${order.reference}`;
  await sendPlainEmail(order.email, `Payment received — order ${order.reference}`, text).catch(() => undefined);
  await notifyAdmins(`New paid order ${order.reference} — ${formatPkr(order.total_pkr)}`, `${order.full_name} <${order.email}> ${order.phone} (${order.city})\n${lines(order)}\nTotal: ${formatPkr(order.total_pkr)}\nNotes: ${order.notes || "—"}`);
}
