import type { Metadata } from "next";
import { CheckoutForm } from "@/components/Checkout";
import { Container, Notice, PageHero } from "@/components/ui";
import { getCartServices } from "@/lib/cart-catalog";
import { safepayConfig, servicesEnabled } from "@/lib/env";
import { isDatabaseConfigured } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false }, alternates: { canonical: "/checkout" } };

export default async function CheckoutPage() {
  const cfg = safepayConfig();
  const open = servicesEnabled();
  const services = open ? await getCartServices() : [];
  return (
    <>
      <PageHero eyebrow="Secure checkout" title="Checkout" intro="Enter your details, review your order and pay securely with Safepay." />
      <Container className="py-14">
        {open ? <CheckoutForm services={services} paymentReady={!!cfg && isDatabaseConfigured()} env={cfg?.env ?? null} /> : <Notice tone="info" title="Online orders are not open yet">Please check back soon.</Notice>}
      </Container>
    </>
  );
}
