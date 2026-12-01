import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink, Card, Container } from "@/components/ui";
import { getOrder, markOrderCancelled } from "@/lib/orders";
import { whatsappLink } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Payment cancelled", robots: { index: false, follow: false } };

export default async function OrderCancelledPage({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const ref = String((await searchParams).order ?? "").toUpperCase();
  const order = await getOrder(ref);
  if (order) {
    const checked = await markOrderCancelled(order);
    if (checked.status === "paid") redirect(`/checkout/complete?order=${checked.reference}`);
  }
  const wa = whatsappLink(order ? `Hello 360 Consultancy, I need help paying for order ${order.reference}.` : undefined);
  return (
    <Container className="max-w-2xl py-16">
      <Card className="p-8 text-center">
        <h1 className="text-3xl font-extrabold text-navy-900">Payment cancelled</h1>
        <p className="mt-3 text-muted">You cancelled the payment, so no money was taken. Your cart is still saved — you can try again whenever you are ready.</p>
        {order && <p className="mt-4 text-sm text-muted">Order reference: <strong className="font-mono text-navy-900">{order.reference}</strong></p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/checkout">Return to checkout</ButtonLink>
          {wa && <ButtonLink href={wa} target="_blank" rel="noopener noreferrer" variant="secondary">Need help? WhatsApp us</ButtonLink>}
        </div>
      </Card>
    </Container>
  );
}
