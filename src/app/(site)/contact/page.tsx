import { Clock, Mail, MapPin, MessageCircle, Phone, Receipt } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { POLICY_LINKS } from "@/components/LegalPage";
import { ButtonLink, Card, Container, PageHero } from "@/components/ui";
import { site, whatsappLink } from "@/lib/site";

export const metadata: Metadata = { title: "Contact Us", description: "Contact 360 Consultancy customer support by WhatsApp, phone or email.", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  const c = site.contact;
  const wa = whatsappLink();
  const items = [
    wa && { Icon: MessageCircle, label: "WhatsApp", value: c.phone, href: wa, note: "Fastest reply — usually within 1 hour in support hours" },
    c.phone && { Icon: Phone, label: "Phone", value: c.phone, href: `tel:${c.phone.replace(/\s/g, "")}`, note: "Call during support hours" },
    c.email && { Icon: Mail, label: "Email", value: c.email, href: `mailto:${c.email}`, note: "We reply within 1 business day" },
    c.address && { Icon: MapPin, label: "Business address", value: c.address, href: undefined, note: "Visits by appointment only" },
    { Icon: Clock, label: "Support hours", value: site.hours, href: undefined, note: "Closed Sundays and public holidays" },
  ].filter(Boolean) as { Icon: typeof Mail; label: string; value: string; href?: string; note: string }[];

  return (
    <>
      <PageHero eyebrow="Contact & support" title="We're here to help" intro="Questions before you buy, help with an order, or a refund request — reach our support team on any channel below." />
      <Container className="py-16">
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ Icon, label, value, href, note }) => (
            <li key={label}>
              <Card className="flex h-full items-start gap-4">
                <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-navy-900 text-gold-300"><Icon className="size-5" /></span>
                <div>
                  <p className="text-sm font-semibold text-muted">{label}</p>
                  {href ? <a href={href} className="break-all text-lg font-bold text-navy-900 hover:underline" {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{value}</a> : <p className="text-lg font-bold text-navy-900">{value}</p>}
                  <p className="mt-1 text-xs text-muted">{note}</p>
                </div>
              </Card>
            </li>
          ))}
        </ul>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-navy-900"><Receipt className="size-5 text-gold-600" /> Help with an order</h2>
            <p className="mt-2 text-sm text-muted">Please quote your order reference (for example <span className="font-mono">ORD-XXXXXXXXXX</span>) from your confirmation email. We answer order questions within 1 business day and confirm refund decisions within 3 business days.</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {wa && <ButtonLink href={wa} target="_blank" rel="noopener noreferrer">WhatsApp support</ButtonLink>}
              {c.email && <ButtonLink href={`mailto:${c.email}?subject=Order%20help`} variant="secondary">Email support</ButtonLink>}
            </div>
          </Card>
          <Card className="p-6">
            <h2 className="text-lg font-extrabold text-navy-900">Policies</h2>
            <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              {POLICY_LINKS.map((l) => <li key={l.href}><Link href={l.href} className="font-semibold text-navy-700 underline underline-offset-2">{l.label}</Link></li>)}
            </ul>
            <div className="mt-5 flex flex-wrap gap-3"><ButtonLink href="/services">Browse services</ButtonLink><ButtonLink href="/pricing" variant="secondary">Pricing</ButtonLink></div>
          </Card>
        </div>
      </Container>
    </>
  );
}
