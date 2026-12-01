import Link from "next/link";
import { site } from "@/lib/site";
import { Container, PageHero } from "./ui";

export const POLICY_LINKS = [
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/refund-policy", label: "Refund & Cancellation Policy" },
  { href: "/service-delivery-policy", label: "Service Delivery Policy" },
] as const;

export function LegalPage({ title, updated, intro, children }: { title: string; updated: string; intro?: string; children: React.ReactNode }) {
  const c = site.contact;
  return (
    <>
      <PageHero eyebrow="Policies" title={title} intro={intro} />
      <Container className="grid max-w-5xl gap-10 py-14 lg:grid-cols-[1fr_15rem]">
        <article>
          <p className="text-sm font-semibold text-muted">Last updated: {updated}</p>
          <div className="prose-legal mt-6">{children}</div>
          <div className="prose-legal mt-10 rounded-2xl border border-line bg-mist p-6">
            <h2 className="!mt-0">Contact us</h2>
            <p>Questions about this policy? Contact {site.name} customer support:</p>
            <ul>
              {c.email && <li>Email: <a href={`mailto:${c.email}`}>{c.email}</a></li>}
              {c.phone && <li>Phone / WhatsApp: <a href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a></li>}
              {c.address && <li>Address: {c.address}</li>}
              <li>Support hours: {site.hours}</li>
            </ul>
          </div>
        </article>
        <nav aria-label="Policies" className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Our policies</p>
          <ul className="mt-3 space-y-1 text-sm">
            {POLICY_LINKS.map((l) => <li key={l.href}><Link href={l.href} className="block rounded-lg px-3 py-2 font-semibold text-navy-800 hover:bg-mist">{l.label}</Link></li>)}
          </ul>
        </nav>
      </Container>
    </>
  );
}
