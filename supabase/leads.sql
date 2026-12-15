-- Webstride Studios — leads table
-- Run this once in the Supabase dashboard: SQL Editor → New query → paste → Run.

create extension if not exists pgcrypto;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  business text not null,
  email text not null,
  phone text,
  plan text,
  extras jsonb not null default '[]'::jsonb,
  estimate numeric,
  message text,
  status text not null default 'new'
);

-- Row Level Security ON, with no public policies: the anon/public key
-- cannot read or write this table at all. Only the service_role key
-- (used server-side in app/api/contact/route.ts) bypasses RLS.
alter table public.leads enable row level security;

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_status_idx on public.leads (status);
