import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { DEFAULT_TIMELINE, DELIVERY_TIMELINES } from "@/data/delivery";
import { getPublicServices } from "@/lib/catalog";
import { servicesEnabled } from "@/lib/env";
import { formatPkr } from "@/lib/pricing";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Service Delivery Policy", description: "How and when 360 Consultancy delivers each service after payment.", alternates: { canonical: "/service-delivery-policy" } };

export default async function ServiceDeliveryPolicy() {
  const services = servicesEnabled() ? (await getPublicServices()).filter((s) => s.fee_pkr > 0) : [];
  return (
    <LegalPage title="Service Delivery Policy" updated="1 December 2026" intro="Our services are delivered online. Here is exactly how and when you receive what you paid for.">
      <h2>1. Digital services — nothing is shipped</h2>
      <p>{site.name} sells consultancy services only. We do not sell or ship physical goods, so there are <strong>no shipping or delivery charges</strong>. Every service is delivered online or by phone: video/phone call, email, WhatsApp, or your secure client portal. You can use our services from anywhere in Pakistan or abroad.</p>

      <h2>2. After you pay</h2>
      <ol className="list-decimal pl-5">
        <li><strong>Instantly:</strong> you see an order confirmation page and receive a confirmation email with your order reference.</li>
        <li><strong>Within 1 business day:</strong> a consultant contacts you by WhatsApp/phone or email to confirm details and schedule your service.</li>
        <li><strong>Delivery:</strong> we deliver the service within the timeline below. Business days are Monday to Saturday, excluding public holidays in Pakistan.</li>
        <li><strong>Completion:</strong> we confirm by email when your service has been delivered.</li>
      </ol>

      <h2>3. Delivery timelines by service</h2>
      <table>
        <thead><tr><th>Service</th><th>How it is delivered</th><th>When</th></tr></thead>
        <tbody>
          {services.length ? services.map((s) => {
            const t = DELIVERY_TIMELINES[s.slug] ?? DEFAULT_TIMELINE;
            return <tr key={s.id}><td><strong>{s.title}</strong><br />{s.fee_is_starting_price ? "from " : ""}{formatPkr(s.fee_pkr)}</td><td>{t.how}</td><td>{t.when}</td></tr>;
          }) : (
            <tr><td>All services</td><td>{DEFAULT_TIMELINE.how}</td><td>{DEFAULT_TIMELINE.when}</td></tr>
          )}
        </tbody>
      </table>

      <h2>4. What we need from you</h2>
      <p>Timelines that depend on documents start when we have received <strong>all</strong> the documents and information we asked for. If something is missing we will tell you within 1 business day, and the timeline pauses until it arrives.</p>

      <h2>5. Scheduling calls</h2>
      <p>Calls are held during our support hours ({site.hours}). We offer you at least two time slots. You can reschedule free of charge up to 12 hours before the call.</p>

      <h2>6. Delays</h2>
      <p>If we cannot meet a timeline, we will tell you before it is due and give a new date. If we miss a timeline for reasons not caused by you, you may cancel for a full refund under our <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>.</p>

      <h2>7. Third-party processing times</h2>
      <p>Embassy, VFS/Gerry&apos;s, university and other third-party processing times are outside our control and are not part of our delivery timeline.</p>

      <h2>8. Did not receive your service?</h2>
      <p>Contact us with your order reference and we will respond within 1 business day.</p>
    </LegalPage>
  );
}
