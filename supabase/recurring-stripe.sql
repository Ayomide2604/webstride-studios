-- Webstride Studios — Stripe pause/resume sync for recurring payments.
-- Run once in Supabase SQL Editor (after invoices.sql).
-- SANDBOX FIRST: link TEST subscriptions (sub_... from Stripe test mode)
-- and use sk_test_ / test whsec_ keys in Vercel. Never mix test and live
-- ids/keys. Live mode is not verified yet.

alter table public.recurring_payments
  add column if not exists stripe_subscription_id text,
  add column if not exists stripe_customer_id text,
  add column if not exists status text not null default 'active'
    check (status in ('active', 'paused', 'cancelled'));

-- Backfill status from the legacy active flag.
update public.recurring_payments
  set status = case when active then 'active' else 'paused' end
  where status = 'active' and active = false;

-- One local recurring payment per Stripe subscription.
create unique index if not exists recurring_payments_stripe_sub_uidx
  on public.recurring_payments (stripe_subscription_id)
  where stripe_subscription_id is not null;
create index if not exists recurring_payments_stripe_customer_idx
  on public.recurring_payments (stripe_customer_id);
create index if not exists recurring_payments_status_idx
  on public.recurring_payments (status);

alter table public.recurring_payments enable row level security;
