# Deployment (Cloudflare Workers + D1 + R2)

The site runs as a Cloudflare Worker (Next.js through OpenNext). Data lives in **D1** (SQLite, binding `DB`) and client
documents in a private **R2** bucket (binding `DOCS`). No Supabase and no Vercel are used any more.

> Plan note: the Worker is about 2.8 MiB gzipped and login hashing (bcrypt) is CPU-heavy. The **Workers Paid** plan
> (USD 5/month) is recommended; on the Free plan (10 ms CPU per request) sign-in and some pages can fail.

## 1. One-time setup in the Cloudflare dashboard
1. **D1**: Storage & Databases → D1 → Create database, name `360consultancy-db`. Copy its **Database ID**.
2. **R2**: Storage & Databases → R2 → Create bucket, name `360consultancy-docs` (keep it private; do not enable a public URL).
3. Edit `wrangler.jsonc` (GitHub web editor is fine): replace `REPLACE_WITH_D1_DATABASE_ID` with the Database ID.
4. Create the tables: D1 → `360consultancy-db` → Console. Paste the contents of `d1/migrations/0001_schema.sql`, run;
   then paste `d1/migrations/0002_seed.sql`, run. (Or from a terminal: `npm run db:migrate:remote`.)

## 2. Connect GitHub (Workers Builds)
Workers & Pages → Create → Import a repository → `adnan267/360Consultancy`.
- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npx wrangler deploy`
- Production branch: `main`
- Build variable `NEXT_PUBLIC_SITE_URL` = `https://360consultancy.pk` (public values are baked in at build time; add any other `NEXT_PUBLIC_*` here too).

## 3. Settings → Variables and Secrets (runtime)
Required secrets: `SESSION_SECRET` (random, 32+ characters).
First admin: add secrets `ADMIN_BOOTSTRAP_EMAIL` and `ADMIN_BOOTSTRAP_PASSWORD` (12+ characters), open `/admin/login` and
sign in once with exactly those values. The admin account is created; then **delete both secrets**. (It only works while
there are no admins.) Further staff accounts are added in Admin → Team.
Optional / when verified: `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_PROVIDER=resend`, `ADMIN_NOTIFY_EMAIL`, `BANK_*`,
`NOWPAYMENTS_*`, `SAFEPAY_*`, `NEXT_PUBLIC_*` contact details. Feature flags (`SERVICES_ENABLED`, `PORTAL_ENABLED`,
`LEADS_ENABLED`) are in `wrangler.jsonc` under `vars`; a value set in the dashboard replaces it. See `.env.example`.
Changing a variable needs a redeploy.

## Email (Gmail, no Resend)
Receive: Cloudflare Email Routing forwards `admin@360consultancy.pk` to your Gmail.
Send from Gmail: Gmail -> Settings -> Accounts -> Send mail as -> add `admin@360consultancy.pk` using SMTP `smtp.gmail.com`,
port 587 (TLS), your Gmail address and a Google **App Password** (needs 2-step verification on).
Send from the website: set secrets `EMAIL_PROVIDER=gmail`, `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `EMAIL_FROM="360 Consultancy <admin@360consultancy.pk>"`,
`EMAIL_REPLY_TO=admin@360consultancy.pk`, `ADMIN_NOTIFY_EMAIL`. DNS: merge SPF into one record
(`v=spf1 include:_spf.mx.cloudflare.net include:_spf.google.com ~all`) and add `_dmarc` TXT `v=DMARC1; p=none; rua=mailto:admin@360consultancy.pk`.
Gmail allows roughly 500 messages per day for a free account.

## 4. Domain (360consultancy.pk)
1. Add the domain to Cloudflare (Websites → Add a domain) and switch the nameservers at the .pk registrar.
2. Worker → Settings → Domains & Routes → Add custom domain: `360consultancy.pk` and `www.360consultancy.pk`.
3. Pick one canonical host and keep `NEXT_PUBLIC_SITE_URL` equal to it (it drives the CSRF origin check, canonical URLs and the sitemap).
4. Update webhook URLs at NOWPayments / Safepay to the final host.

## 5. Post-deploy verification
- `/`, `/services`, `/countries/canada`, `/book` load; `/admin` redirects to `/admin/login`.
- Sign in as the admin; change a service fee and confirm it shows on the public site straight away.
- `curl -I https://360consultancy.pk` shows the security headers.
- Test a booking end to end with `SERVICES_ENABLED=true` on a test deployment before enabling it in production.

## Local development
`npm install`, then `npm run db:migrate:local` once, put secrets in `.dev.vars`, then `npm run dev` (uses a local D1/R2) or
`npm run preview` (runs the real Worker build locally).
