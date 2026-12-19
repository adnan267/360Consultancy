# Operations

## Backups & recovery
- D1 has automatic Time Travel: restore the database to any minute of the last 30 days (Paid plan) from the dashboard or `wrangler d1 time-travel restore`.
- Manual export (weekly at minimum before launch): `npx wrangler d1 export DB --remote --output backup-$(date +%F).sql`. Store encrypted, off-site.
- Rehearse a restore once before launch: create a scratch D1 database and run `wrangler d1 execute <name> --remote --file backup.sql`.
- R2 documents are not covered by D1 Time Travel; copy the `360consultancy-docs` bucket periodically if the documents matter.
- Backups contain customer personal data: encrypt and restrict access.

## Data retention
`bookings.delete_after` defaults to 2 years (**placeholder — confirm with legal advice**). Purge completed/cancelled bookings past that date:
Run in the D1 Console: `delete from bookings where delete_after < date('now') and status in ('completed','cancelled');`
Audit rows are append-only; rows tied to a deleted booking keep no customer PII (notes are the only free text — avoid personal data in notes).

## Admin users
Create/reset: `npm run create-admin -- email role`. Roles: `admin` (everything) and `staff` (view, notes, non-payment status changes). Deactivate by setting `admin_users.is_active=false`. Sessions last 8 hours; rotating `SESSION_SECRET` signs everyone out.

## Payment verification procedure
1. Customer says they paid → set payment **under review** (optional: record the reference they quote).
2. Admin checks the **actual bank account record**. A screenshot alone is never sufficient.
3. Enter the bank transaction reference and the amount actually received; amount must equal the amount due. Verify.
4. Set the booking **Confirmed**. Every step is in the audit history.

## Known limitations
- Status change + audit insert are separate statements (not one DB transaction). A failure between them could leave a state change without its audit row; move to a SQL function for atomicity.
- No automatic data-subject export/deletion tooling; do these manually in SQL.

## Leads and scholarships
- Leads (`/admin/leads`) are retained per the migration default; run `delete from leads where delete_after < date('now');` in the D1 Console on a schedule once the retention period is decided.
- Re-verify each scholarship and country fact against its official page before changing `last_verified`; records without verification cannot be published (DB constraint).

## Cases and documents
- Run `delete from cases where delete_after is not null and delete_after < date('now');` in the D1 Console once retention is decided (`cases.delete_after` is a 2-year placeholder). Also delete the matching files from the R2 bucket `360consultancy-docs` — the SQL removes rows only.
- Reset a client's password manually: update `clients.password_hash` with a bcrypt hash (cost 12) generated locally.
- Document downloads by staff appear in the case timeline (`document_downloaded`).

## Accounts, roles and email (migrations 0008–0011)
- Roles: admin, staff, consultant, finance, support (least privilege; only admin manages content/team/settings). Add team with `npm run create-admin -- email role`.
- Client email verification and password reset need a working email provider (`EMAIL_PROVIDER=resend`, `RESEND_API_KEY`, verified sender domain). Until then verification is NOT enforced and reset shows "contact us".
- Optional: `NEXT_PUBLIC_GA_ID` (loads only after cookie consent), `NEXT_PUBLIC_GSC_VERIFICATION`.
- Editable in admin: SEO settings, FAQs, blog, team, data requests (export/delete), case messages (internal notes are staff-only).
- Invoice numbers (INV-YYYY-NNNNNN) are assigned by DB trigger when a payment is verified.

## Known limitations
- Uploads are checked by size/type/magic bytes but not virus-scanned.
- No online payment gateway; payments are bank transfer verified by staff.
- Images are a manifest only (docs/ASSETS.md).

## NOWPayments (migration 0012)
1. In the NOWPayments dashboard create an API key and an IPN secret; set the IPN callback to `https://360consultancy.pk/api/webhooks/nowpayments` and add your USDT (TRC20) payout wallet.
2. Set in Cloudflare (Worker → Settings → Variables and Secrets): `NOWPAYMENTS_API_KEY`, `NOWPAYMENTS_IPN_SECRET`, optionally `NOWPAYMENTS_PRICE_CURRENCY` (`pkr`, or `usd` + `PKR_PER_USD`) and `NOWPAYMENTS_PAY_CURRENCY` (default empty = client chooses the coin). Redeploy.
3. Clients then see "Pay online" instead of bank details. Status `finished` + matching invoice id, amount and currency verifies the payment automatically (audit actor `provider:nowpayments`); anything else is left for manual review and emailed to admins.
4. Test with a small real payment first (or NOWPayments sandbox via `NOWPAYMENTS_API_BASE=https://api-sandbox.nowpayments.io`).
Scope: portal case payments. Consultation bookings still use the manual flow.

## Handover, questions, templates, notifications (migrations 0014–0016)
- **Handover**: on a case in "Review complete"/"Submitted", staff upload final files (PDF/images), then use *Complete case*. This is consultancy completion only; the **official visa decision** is recorded separately (needs a recorded submission and a source note) and never changes the consultancy status.
- **Payment terms**: before any online payment the client sees a proposal summary and must tick the terms box; the server refuses without it and the acceptance (terms version, amount) is written to the audit log. Bump `PAYMENT_TERMS_VERSION` in `src/lib/cases.ts` when terms change.
- **Admin → Wizard questions**: extra questions on the public wizard (text / choose one / yes-no, optionally per purpose). Answers show on each lead.
- **Admin → Email templates**: edit client emails (placeholders `{{name}} {{reference}} {{status}} {{link}}`). Emails send only when an email provider is enabled.
- **Notifications**: every status change, confirmed payment, handover and staff message also appears in the client's portal notification centre.
- New services from migration 0014 are inactive with fee 0; activate them under Services & pricing after setting real fees.

## Packages and new services (Admin)

- **Admin → Packages:** add, edit, hide or delete tour packages and religious tour packages (Umrah, Hajj, Makkah & Madinah Ziyarat, Iraq, Iran, Other). Each package has its own price. The price is shown on the website only when "Show the price" is ticked; otherwise visitors see "Price on request".
- **Admin → Services & pricing → Add a new service:** creates a new service (inactive until you tick Active). A fee above 0 is needed before bookings can be taken.
- Jerusalem & Al-Aqsa is an information page only (Pakistani passports are not valid for Israel); packages are not shown there.

## Study Abroad (countries, universities, scholarships)
Admin → **Study Abroad** lists and edits all three record types (unlimited add). Starter records load automatically the first time the tables are empty.
Rule: fill a field only when an official source states it; blank fields show "check the official site" publicly. A ranking needs its source and year. `tuition_free_note` on a university is what puts it on the Tuition-Free page — fill it only if the university or national portal says so. Scholarships marked `full` must come from the official page. Starter data lives in `src/data/study.ts`.
