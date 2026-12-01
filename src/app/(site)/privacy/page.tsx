import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy Policy", description: "How 360 Consultancy collects, uses and protects your personal information.", alternates: { canonical: "/privacy" } };

export default function Privacy() {
  const contact = site.contact.email || "the contact details on this page";
  return (
    <LegalPage title="Privacy Policy" updated="1 December 2026" intro="We collect only what we need to deliver your service, and we never sell your data.">
      <h2>1. Who we are</h2>
      <p>{site.name} (&quot;we&quot;) operates {site.domain} and is responsible for the personal information described in this policy. Contact us about privacy at {contact}.</p>

      <h2>2. Information we collect</h2>
      <ul>
        <li><strong>Order and contact details:</strong> your name, email, phone/WhatsApp number, city, country of interest and any notes you add at checkout or in our forms.</li>
        <li><strong>Payment information:</strong> payments are processed by Safepay. Card, bank and wallet details are entered on Safepay&apos;s secure page; we do <strong>not</strong> receive or store your card number or CVV. We receive only the payment status, amount and a Safepay transaction reference.</li>
        <li><strong>Client portal and documents:</strong> if you create an account we store your name, email, optional phone and a securely hashed password. Documents you upload for review (for example passport pages, certificates or bank statements) are kept in private storage.</li>
        <li><strong>Chat and wizard answers:</strong> messages you send through the website chat and answers you give in the &quot;Find Visa Options&quot; tool.</li>
        <li><strong>Technical data:</strong> IP address and basic device/browser information for security and fraud prevention, and, only if you accept analytics cookies, anonymous usage statistics.</li>
      </ul>

      <h2>3. How we use it</h2>
      <ul>
        <li>To process your order and payment, send confirmations and receipts.</li>
        <li>To contact you, schedule and deliver the service you bought.</li>
        <li>To review your documents and prepare your file, when that is part of your service.</li>
        <li>To answer questions, handle refunds and complaints, and keep accounting records.</li>
        <li>To protect the website and our customers from fraud and abuse.</li>
      </ul>
      <p>We do not use your documents for any other purpose, and we do not send marketing messages unless you ask us to.</p>

      <h2>4. Who we share it with</h2>
      <p>We share personal information only with service providers who help us run our business, and only as needed: Safepay (payment processing), our website hosting and database providers, and our email provider. They may process data only on our instructions. We never sell or rent your personal information. We will submit documents to an embassy, university or other organisation only when you ask us to as part of your service. We may disclose information if required by law.</p>

      <h2>5. How long we keep it</h2>
      <p>We keep order and payment records for as long as needed for accounting and legal purposes (normally up to 5 years). Uploaded documents are deleted within 12 months after your service is completed, or sooner if you ask us to delete them.</p>

      <h2>6. Security</h2>
      <p>We use encrypted connections (HTTPS), private storage, access controls limited to authorised staff, and logging of staff access to documents. Online payments are handled by Safepay on its PCI-DSS compliant platform. No system is completely secure, but we work to protect your information.</p>

      <h2>7. Your rights</h2>
      <p>You can ask us to access, correct or delete your personal information, or to stop using it, by contacting us. Logged-in clients can also send a data request from the client portal. We respond within 30 days.</p>

      <h2>8. Cookies</h2>
      <p>We use essential cookies to keep you signed in and to remember your cart. Analytics cookies are used only if you accept them, and you can change your choice at any time using &quot;Cookie preferences&quot; in the footer.</p>

      <h2>9. Changes</h2>
      <p>We may update this policy. The latest version is always on this page with its &quot;last updated&quot; date.</p>
    </LegalPage>
  );
}
