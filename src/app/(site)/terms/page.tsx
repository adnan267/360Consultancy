import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Terms & Conditions", description: "The terms that apply when you use the 360 Consultancy website and buy our consultancy services.", alternates: { canonical: "/terms" } };

export default function Terms() {
  const c = site.contact;
  return (
    <LegalPage title="Terms & Conditions" updated="1 December 2026" intro="Please read these terms before buying a service. By placing an order you agree to them.">
      <h2>1. About us</h2>
      <p>This website, {site.domain}, is operated by {site.name} (&quot;we&quot;, &quot;us&quot;, &quot;our&quot;), a visa and study-abroad consultancy based in Pakistan{c.address ? ` with its business address at ${c.address}` : ""}. You can reach us at {c.email || "the email shown on our Contact page"} or on {c.phone} (phone/WhatsApp).</p>

      <h2>2. What we provide</h2>
      <p>We provide professional consultancy services: visa and immigration guidance, country and route suggestions, document checklists and document review, visa file preparation, CV/SOP and cover-letter writing, interview preparation, study-abroad and university admission guidance, and travel/tour planning advice. Each service, what it includes, what it does not include and its price are described on our <Link href="/services">Services</Link> and <Link href="/pricing">Pricing</Link> pages.</p>
      <p>We are a private consultancy. We are <strong>not</strong> an embassy, consulate, government department, university or airline, and we do not issue visas, admissions, work permits or tickets.</p>

      <h2>3. No guarantee of outcome</h2>
      <p>Visa, immigration, admission and scholarship decisions are made only by the relevant authority or institution. Our fee is for our professional time and advice. We do not and cannot guarantee that any application will be approved, and a refusal by an authority is not, by itself, a reason for a refund (see our <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>).</p>

      <h2>4. Eligibility and accounts</h2>
      <p>You must be at least 18 years old and able to enter into a binding contract to place an order. If you create a client account, keep your password confidential; you are responsible for activity under your account.</p>

      <h2>5. Prices and payment</h2>
      <ul>
        <li>All prices are shown in Pakistani Rupees (PKR) and are the full price for our service. There are no hidden charges.</li>
        <li>Prices do <strong>not</strong> include third-party costs such as embassy/visa fees, biometric or VFS/Gerry&apos;s fees, courier fees, translation or attestation fees, university application fees or travel costs. You pay these directly to the relevant organisation.</li>
        <li>Payment is taken online in advance through our payment partner <strong>Safepay</strong> by debit/credit card, bank account or mobile wallet. Your card details are entered on Safepay&apos;s secure page and are never seen or stored by us.</li>
        <li>An order is confirmed only when Safepay confirms the payment. You will see a confirmation page and receive a confirmation email with your order reference.</li>
        <li>We may change prices at any time, but the price you paid for a confirmed order will not change.</li>
      </ul>

      <h2>6. How services are delivered</h2>
      <p>All our services are delivered online or by phone — by video/phone call, email, WhatsApp or through your client portal. Nothing is shipped physically. Delivery timelines for each service are set out in our <Link href="/service-delivery-policy">Service Delivery Policy</Link>.</p>

      <h2>7. Your responsibilities</h2>
      <ul>
        <li>Give us complete, accurate and truthful information and genuine documents. We will not work with forged or misleading documents and may end the service if we find any.</li>
        <li>Respond to our requests for information within a reasonable time. Delays caused by missing information extend the delivery timeline.</li>
        <li>Check all information before you submit any application. You remain responsible for your own application and for meeting the authority&apos;s requirements and deadlines.</li>
        <li>Confirm current rules on the official government website before you rely on them, as requirements change without notice.</li>
      </ul>

      <h2>8. Cancellations and refunds</h2>
      <p>You may cancel an order and request a refund as described in our <Link href="/refund-policy">Refund &amp; Cancellation Policy</Link>, which forms part of these terms.</p>

      <h2>9. Website information and intellectual property</h2>
      <p>Country guides, checklists and tools on this website are general information, not legal advice for your particular case. The website content, logo and materials are owned by {site.name}. Documents we prepare for you (for example a CV or a visa file checklist) are for your personal use.</p>

      <h2>10. Prohibited use</h2>
      <p>You must not misuse the website, attempt to gain unauthorised access, submit false payment information, or use our services for any unlawful purpose, including immigration fraud.</p>

      <h2>11. Limitation of liability</h2>
      <p>To the extent permitted by law, our total liability to you for any order is limited to the amount you paid for that order. We are not liable for decisions of embassies, governments, universities or other third parties, for changes in their rules, or for indirect losses such as lost travel bookings. Nothing in these terms limits liability that cannot be limited by law.</p>

      <h2>12. Complaints</h2>
      <p>If you are unhappy with our service, contact us with your order reference. We acknowledge complaints within 1 business day and aim to resolve them within 7 business days.</p>

      <h2>13. Governing law</h2>
      <p>These terms are governed by the laws of the Islamic Republic of Pakistan, and any dispute will be subject to the jurisdiction of the competent courts of Pakistan.</p>

      <h2>14. Changes to these terms</h2>
      <p>We may update these terms from time to time. The version published on this page at the time you place your order applies to that order.</p>
    </LegalPage>
  );
}
