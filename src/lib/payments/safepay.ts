import { safepayConfig } from "../env";

/**
 * Safepay hosted checkout ("Express Checkout", API v3).
 *
 * 1. POST /order/payments/v3/        → payment session (tracker token)   [server, secret key]
 * 2. POST /client/passport/v1/token  → short-lived auth token (tbt)      [server, secret key]
 * 3. Redirect the shopper to {checkoutBase}?environment&tracker&tbt&source=hosted&redirect_url&cancel_url
 * 4. Safepay sends the shopper back to redirect_url?tracker=…  — this is NOT proof of payment.
 * 5. We confirm by fetching GET /reporter/api/v1/payments/{tracker} with the secret key and
 *    accepting only state TRACKER_ENDED for the tracker we created for that order.
 *
 * Amounts are sent in the lowest denomination (paisa): PKR 15,000 → 1,500,000.
 */

export const safepayEnabled = () => safepayConfig() !== null;

type Fetch = typeof fetch;
let fetchImpl: Fetch | null = null;
/** Tests inject a fake fetch here. */
export function setSafepayFetchForTests(f: Fetch | null) {
  fetchImpl = f;
}
const doFetch: Fetch = (input, init) => (fetchImpl ?? fetch)(input, init);

async function call(path: string, init: { method: "GET" | "POST"; body?: unknown }): Promise<{ ok: boolean; status: number; data: unknown }> {
  const cfg = safepayConfig();
  if (!cfg) return { ok: false, status: 0, data: null };
  const res = await doFetch(`${cfg.apiBase}${path}`, {
    method: init.method,
    headers: { accept: "application/json", "content-type": "application/json", "x-sfpy-merchant-secret": cfg.secretKey },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

const get = (v: unknown, ...path: string[]): unknown => path.reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), v);

export interface CheckoutSessionInput {
  orderReference: string;
  amountPkr: number;
  redirectUrl: string;
  cancelUrl: string;
}

export async function createCheckoutSession(inp: CheckoutSessionInput): Promise<{ tracker: string; url: string } | { error: string }> {
  const cfg = safepayConfig();
  if (!cfg) return { error: "Online payment is not available right now." };
  if (!Number.isInteger(inp.amountPkr) || inp.amountPkr <= 0) return { error: "Invalid amount." };
  try {
    const session = await call("/order/payments/v3/", {
      method: "POST",
      body: {
        merchant_api_key: cfg.apiKey,
        intent: cfg.intent,
        mode: "payment",
        currency: "PKR",
        amount: inp.amountPkr * 100,
        metadata: { order_id: inp.orderReference },
      },
    });
    const tracker = get(session.data, "data", "tracker", "token");
    if (!session.ok || typeof tracker !== "string" || !tracker.startsWith("track_")) {
      console.error("[safepay] session setup failed", session.status, JSON.stringify(get(session.data, "status") ?? "").slice(0, 300));
      return { error: "Could not start the payment. Please try again or contact us." };
    }
    const passport = await call("/client/passport/v1/token", { method: "POST" });
    const tbt = get(passport.data, "data");
    if (!passport.ok || typeof tbt !== "string" || !tbt) {
      console.error("[safepay] passport token failed", passport.status);
      return { error: "Could not start the payment. Please try again or contact us." };
    }
    const q = new URLSearchParams({ environment: cfg.env, tracker, tbt, source: "hosted", redirect_url: inp.redirectUrl, cancel_url: inp.cancelUrl });
    return { tracker, url: `${cfg.checkoutBase}?${q.toString()}` };
  } catch (e) {
    console.error("[safepay] session error", e);
    return { error: "Could not reach the payment service. Please try again." };
  }
}

export type TrackerOutcome = { state: "paid"; reference: string | null } | { state: "pending" | "failed" | "unknown"; reason?: string };

/** Asks Safepay (authenticated) whether a tracker has been paid. Never trusts browser parameters. */
export async function fetchTrackerOutcome(tracker: string, expectedAmountPkr: number): Promise<TrackerOutcome> {
  if (!/^track_[A-Za-z0-9-]{8,80}$/.test(tracker)) return { state: "unknown", reason: "bad tracker" };
  try {
    const r = await call(`/reporter/api/v1/payments/${encodeURIComponent(tracker)}`, { method: "GET" });
    if (!r.ok) return { state: "unknown", reason: `reporter ${r.status}` };
    const t = get(r.data, "data", "tracker") ?? get(r.data, "data");
    const token = get(t, "token");
    if (typeof token === "string" && token !== tracker) return { state: "unknown", reason: "tracker mismatch" };
    const state = String(get(t, "state") ?? "");
    // Where Safepay reports the amount, it must match what we charged (in paisa).
    const amount = [get(t, "purchase_totals", "quote_amount", "amount"), get(t, "purchase_totals", "total", "amount"), get(t, "amount")].find((v) => typeof v === "number") as number | undefined;
    if (amount !== undefined && amount !== expectedAmountPkr * 100) return { state: "failed", reason: "amount mismatch" };
    if (state === "TRACKER_ENDED") {
      const ref = get(t, "reference") ?? get(t, "reference_code") ?? get(t, "transaction", "reference");
      return { state: "paid", reference: typeof ref === "string" || typeof ref === "number" ? String(ref) : null };
    }
    if (state === "TRACKER_FAILED" || state === "TRACKER_CANCELLED" || state === "TRACKER_EXPIRED") return { state: "failed", reason: state };
    return { state: "pending", reason: state || "no state" };
  } catch (e) {
    console.error("[safepay] reporter error", e);
    return { state: "unknown", reason: "network" };
  }
}

/** Pulls a tracker token out of a Safepay webhook body, wherever it sits. The body itself is not trusted. */
export function trackerFromWebhook(body: unknown): string | null {
  const candidates = [get(body, "data", "tracker"), get(body, "data", "tracker", "token"), get(body, "tracker"), get(body, "data", "token"), get(body, "token")];
  const t = candidates.find((v) => typeof v === "string" && v.startsWith("track_"));
  return typeof t === "string" ? t : null;
}
