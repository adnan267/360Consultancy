# Safepay checkout — setup & merchant-review video

## Flow
Services / Pricing → **Add to cart** (or **Buy now**) → `/cart` → `/checkout` (customer details + accept policies) →
**Pay with Safepay** → Safepay hosted page → `/checkout/complete?order=ORD-…` (confirmation) — or `/checkout/cancelled`.

* Prices always come from the `services` table; the browser only sends service slugs.
* An order is marked **paid** only after the server asks Safepay's reporter API (`GET /reporter/api/v1/payments/{tracker}`) and gets `TRACKER_ENDED` for the tracker created for that order (amount checked when reported).
* Webhook: `POST /api/webhooks/safepay` (register in the Safepay dashboard). The body is only used to find the tracker; the result is re-fetched from Safepay.
* Admin: **Online orders** (`/admin/orders`). Refunds are issued from the Safepay dashboard.

## Setup
1. The `orders` table is part of `d1/migrations/0001_schema.sql` (nothing extra to run).
2. Cloudflare → Worker → Settings → Variables and Secrets:
   * `SAFEPAY_ENVIRONMENT=sandbox` (switch to `production` after approval + live keys)
   * `SAFEPAY_API_KEY=sec_…` (public key) and `SAFEPAY_SECRET_KEY=…` (secret key) from the Safepay sandbox dashboard → Developer
   * `NEXT_PUBLIC_BUSINESS_ADDRESS=…` (required by Safepay — shown on Contact, footer and policies)
   * optional `NEXT_PUBLIC_SUPPORT_HOURS`
3. Redeploy. In the Safepay dashboard add the webhook URL `https://<domain>/api/webhooks/safepay`.
4. Test with Safepay sandbox test cards (see Safepay's "Testing" help article).

Amounts are sent in paisa (PKR × 100) as Safepay's v3 API expects the lowest denomination.
