-- Webstride Studios — bookkeeping migration
-- Run once in Supabase SQL Editor after leads.sql + admin.sql.
-- Payments received (income) and expenses, tracked from the /v1 dashboard.

create extension if not exists pgcrypto;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('income', 'expense')),
  category text not null default 'Other',
  description text not null default '',
  amount numeric(12,2) not null check (amount >= 0),
  date date not null default current_date,
  client_name text,
  lead_id uuid references public.leads(id) on delete set null,
  payment_method text,
  recurring boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS ON, no public policies: only the server (service_role) can access.
alter table public.transactions enable row level security;

create index if not exists transactions_date_idx on public.transactions (date desc);
create index if not exists transactions_type_idx on public.transactions (type);
create index if not exists transactions_lead_id_idx on public.transactions (lead_id);
