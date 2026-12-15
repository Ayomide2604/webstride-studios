-- Webstride Studios — unsubscribe / suppression (do-not-email) list
-- Run once in Supabase SQL Editor before deploying the dashboard update.
-- Anyone who replies "unsubscribe" (or bounces / complains) goes here.
-- The dashboard composer warns live and the send API hard-blocks these
-- addresses — no override (CASL: honour unsubscribes, never email again).

create extension if not exists pgcrypto;

create table if not exists public.suppression_list (
  id uuid primary key default gen_random_uuid(),
  -- Stored normalized: trimmed + lowercase (enforced below).
  email text not null check (email = lower(btrim(email)) and email like '%@%.%'),
  business text,
  reason text not null default 'unsubscribe'
    check (reason in ('unsubscribe', 'bounced', 'complaint', 'manual')),
  source text,
  created_at timestamptz not null default now()
);

-- One row per email address, case-insensitive.
create unique index if not exists suppression_list_email_lower_idx
  on public.suppression_list (lower(email));
create index if not exists suppression_list_created_at_idx
  on public.suppression_list (created_at desc);

-- RLS ON, no public policies: only the server (service_role) can access.
alter table public.suppression_list enable row level security;
