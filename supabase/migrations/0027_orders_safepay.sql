-- Service orders paid online through Safepay (card, bank account, wallets).
-- One order = one checkout (one or more fixed-price services from the cart).
-- Prices are copied from public.services at checkout time on the server; the browser never sets an amount.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,                      -- e.g. ORD-7K3M9QXD2P (shown to the customer)
  full_name text not null,
  email text not null,
  phone text not null,
  city text not null default '',
  destination text not null default '',               -- country of interest (free text, optional)
  notes text not null default '',
  items jsonb not null default '[]'::jsonb,           -- [{slug,title,fee_pkr}]
  total_pkr integer not null check (total_pkr > 0),
  currency text not null default 'PKR',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
  provider text not null default 'safepay',
  provider_env text not null default 'sandbox',        -- sandbox | production
  tracker text unique,                                -- Safepay tracker token (track_...)
  provider_ref text,                                  -- Safepay reference code, when returned
  terms_accepted_at timestamptz not null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint order_paid_has_evidence check (status not in ('paid', 'refunded') or (tracker is not null and paid_at is not null))
);

create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_email_idx on public.orders (lower(email));

-- Private: accessed only server-side with the service-role key.
alter table public.orders enable row level security;

-- Final, customer-facing refund line on every service (replaces the earlier draft placeholder).
update public.services
   set refund_terms = 'Full refund if cancelled before work begins or if we do not deliver the service. See our Refund & Cancellation Policy for details.'
 where refund_terms ilike '%draft%' or refund_terms ilike '%pending owner approval%' or refund_terms = '';
