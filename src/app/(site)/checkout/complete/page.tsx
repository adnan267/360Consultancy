import { CheckCircle2, Clock, XCircle } from "lucide-react";
import type { Metadata } from "next";
import { ClearCartOnPaid } from "@/components/Checkout";
import { ButtonLink, Card, Container, Notice } from "@/components/ui";
import { confirmOrderPayment, getOrder } from "@/lib/orders";
import { formatPkr } from "@/lib/pricing";
import { site, whatsappLink } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Order confirmation", robots: { index: false, follow: false } };

const pkt = (iso: string) => new Date(iso).toLocaleString("en-PK", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });

export default async function OrderCompletePage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const ref = String((await searchParams).order ?? "").toUpperCase();
  let order = await getOrder(ref);
  if (!order) {
    return (
      <Container className="max-w-2xl py-16">
        <Notice tone="error" title="Order not found">We could not find this order. If you were charged, contact us with your payment receipt and we will sort it out.</Notice>
        <div className="mt-6"><ButtonLink href="/contact">Contact support</ButtonLink></div>
      </Container>
    );
  }
  order = await confirmOrderPayment(order); // server-to-server check with Safepay; idempotent
  const wa = whatsappLink(`Hello 360 Consultancy, my order reference is ${order.reference}.`);
  const paid = order.status === "paid";

  return (
    <Container className="max-w-3xl py-14">
      {paid && <ClearCartOnPaid />}
      <Card className="p-8 text-center">
        {paid ? <CheckCircle2 className="mx-auto size-14 text-emerald-600" aria-hidden /> : order.status === "pending" ? <Clock className="mx-auto size-14 text-amber-500" aria-hidden /> : <XCircle className="mx-auto size-14 text-red-600" aria-hidden />}
        <h1 className="mt-4 text-3xl font-extrabold text-navy-900">{paid ? "Payment successful — thank you!" : order.status === "pending" ? "We are confirming your payment" : "Payment was not completed"}</h1>
        <p className="mt-2 text-muted">
          {paid ? `Your order is confirmed. A confirmation has been sent to ${order.email}.` : order.status === "pending" ? "This can take a minute. Refresh this page shortly — you will not be charged twice." : "No money was taken for this order. You can try again or choose another card."}
        </p>
        <p className="mt-5 inline-block rounded-xl bg-mist px-4 py-2 text-sm">Order reference: <strong className="font-mono text-navy-900">{order.reference}</strong></p>
      </Card>

      <Card className="mt-6 p-6 sm:p-8">
        <h2 className="text-lg font-extrabold text-navy-900">Order details</h2>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-muted">Name</dt><dd className="font-semibold text-navy-900">{order.full_name}</dd></div>
          <div><dt className="text-muted">Contact</dt><dd className="font-semibold text-navy-900">{order.phone} · {order.email}</dd></div>
          <div><dt className="text-muted">Order date</dt><dd className="font-semibold text-navy-900">{pkt(order.created_at)} (PKT)</dd></div>
          <div><dt className="text-muted">Payment</dt><dd className="font-semibold text-navy-900">Safepay{order.provider_env === "sandbox" ? " (test mode)" : ""} · {paid ? "Paid" : order.status === "pending" ? "Processing" : "Not paid"}{order.provider_ref ? ` · Ref ${order.provider_ref}` : ""}</dd></div>
        </dl>
        <ul className="mt-6 divide-y divide-line border-y border-line text-sm">
          {order.items.map((i) => <li key={i.slug} className="flex justify-between py-3"><span>{i.title}</span><span className="font-semibold">{formatPkr(i.fee_pkr)}</span></li>)}
        </ul>
        <p className="mt-3 flex justify-between text-base font-extrabold text-navy-900"><span>Total {paid ? "paid" : "due"}</span><span>{formatPkr(order.total_pkr)}</span></p>
      </Card>

      {paid ? (
        <Card className="mt-6 p-6 sm:p-8">
          <h2 className="text-lg font-extrabold text-navy-900">What happens next</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-muted">
            <li>A consultant will contact you on WhatsApp/phone or email <strong className="text-navy-900">within 1 business day</strong> to schedule your service.</li>
            <li>We deliver your service online (video/phone call, email, WhatsApp or your client portal) within the timeline in our <a href="/service-delivery-policy" className="font-semibold underline">Service Delivery Policy</a>.</li>
            <li>Need help or want to cancel? See our <a href="/refund-policy" className="font-semibold underline">Refund &amp; Cancellation Policy</a> or contact us quoting <strong className="text-navy-900">{order.reference}</strong>.</li>
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            {wa && <ButtonLink href={wa} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</ButtonLink>}
            <ButtonLink href="/" variant="secondary">Back to home</ButtonLink>
          </div>
        </Card>
      ) : (
        <div className="mt-6 flex flex-wrap gap-3">
          {order.status !== "pending" && <ButtonLink href="/checkout">Try again</ButtonLink>}
          {wa && <ButtonLink href={wa} target="_blank" rel="noopener noreferrer" variant="secondary">Get help on WhatsApp</ButtonLink>}
          {site.contact.email && <ButtonLink href={`mailto:${site.contact.email}`} variant="secondary">Email support</ButtonLink>}
        </div>
      )}
    </Container>
  );
}
