import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Refund & Cancellation Policy", description: "When you can cancel a 360 Consultancy order and how refunds are paid.", alternates: { canonical: "/refund-policy" } };

export default function Refund() {
  return (
    <LegalPage title="Refund & Cancellation Policy" updated="1 December 2026" intro="Clear rules on cancelling an order and getting your money back.">
      <h2>1. Summary</h2>
      <table>
        <thead><tr><th>Situation</th><th>Refund</th></tr></thead>
        <tbody>
          <tr><td>You cancel before we start work on your order</td><td><strong>100%</strong></td></tr>
          <tr><td>We cannot deliver, cancel the service, or miss the delivery time in our Service Delivery Policy (for reasons not caused by you)</td><td><strong>100%</strong></td></tr>
          <tr><td>Duplicate or incorrect charge</td><td><strong>100%</strong> of the extra amount</td></tr>
          <tr><td>You cancel after work has started but before the service is delivered</td><td><strong>50%</strong></td></tr>
          <tr><td>Call consultation cancelled at least 12 hours before the booked time</td><td><strong>100%</strong> or free reschedule</td></tr>
          <tr><td>Missed call consultation without notice</td><td>No refund (one free reschedule offered)</td></tr>
          <tr><td>Service already delivered (call held, report/review/document sent)</td><td>No refund</td></tr>
          <tr><td>Visa, admission or scholarship refused by the authority</td><td>No refund of our fee</td></tr>
        </tbody>
      </table>

      <h2>2. Cancelling an order</h2>
      <p>You can cancel any order by emailing us or sending a WhatsApp message with your <strong>order reference</strong> (for example ORD-XXXXXXXXXX). Cancellation requests should be made within 14 days of payment. &quot;Work has started&quot; means a consultant has held your onboarding call or begun reviewing or preparing your documents; we will tell you when this happens.</p>

      <h2>3. If we do not deliver</h2>
      <p>If we are unable to provide the service you paid for, cancel it ourselves, or fail to deliver within the timeline in our <Link href="/service-delivery-policy">Service Delivery Policy</Link> (unless the delay is because we are waiting for information or documents from you), you are entitled to a full refund of the fee for that service.</p>

      <h2>4. Decisions by authorities</h2>
      <p>Our fee pays for our consultancy work, not for an outcome. A refusal, delay or rejection by an embassy, immigration authority, university or scholarship body is not a ground for refund, because those decisions are made by them. We will, however, help you understand the refusal reasons if that is part of your service.</p>

      <h2>5. Third-party fees</h2>
      <p>Embassy, visa, biometric, VFS/Gerry&apos;s, courier, translation and university fees are paid to those organisations and follow their own refund rules. We cannot refund them.</p>

      <h2>6. How refunds are paid</h2>
      <ul>
        <li>We confirm whether your refund is approved within <strong>3 business days</strong> of your request.</li>
        <li>Approved refunds are returned to the <strong>original payment method</strong> through Safepay (the same card, bank account or wallet). We do not refund in cash or to a different person.</li>
        <li>We initiate approved refunds within <strong>5 business days</strong>. Depending on your bank, the amount normally appears in your account within <strong>7–14 business days</strong> after that.</li>
        <li>You will receive an email confirming the refunded amount.</li>
      </ul>

      <h2>7. Changes instead of cancellation</h2>
      <p>If you want to switch to a different service of equal or higher value, we can transfer what you paid and you pay only the difference. Rescheduling a call is free when requested at least 12 hours in advance.</p>

      <h2>8. Chargebacks</h2>
      <p>Please contact us first if there is a problem — we usually resolve it quickly. If you raise a dispute with your bank, we will share the order details and delivery records with the bank and Safepay.</p>
    </LegalPage>
  );
}
