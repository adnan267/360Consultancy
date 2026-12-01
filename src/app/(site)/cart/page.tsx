import type { Metadata } from "next";
import { CartView } from "@/components/Checkout";
import { Container, Notice, PageHero } from "@/components/ui";
import { getCartServices } from "@/lib/cart-catalog";
import { servicesEnabled } from "@/lib/env";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your Cart", robots: { index: false, follow: true }, alternates: { canonical: "/cart" } };

export default async function CartPage() {
  const services = servicesEnabled() ? await getCartServices() : [];
  return (
    <>
      <PageHero eyebrow="Cart" title="Your selected services" intro="Review your services and fees before checkout. All prices are in Pakistani Rupees (PKR)." />
      <Container className="py-14">
        {servicesEnabled() ? <CartView services={services} /> : <Notice tone="info" title="Online orders are not open yet">Please check back soon.</Notice>}
      </Container>
    </>
  );
}
