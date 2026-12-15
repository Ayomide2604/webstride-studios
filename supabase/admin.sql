-- Webstride Studios — admin dashboard migration
-- Run once in Supabase SQL Editor after leads.sql.

alter table public.leads add column if not exists notes text;
alter table public.leads add column if not exists updated_at timestamptz not null default now();

create table if not exists public.email_log (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  to_email text not null,
  subject text not null,
  template text,
  created_at timestamptz not null default now()
);
alter table public.email_log enable row level security;
create index if not exists email_log_created_at_idx on public.email_log (created_at desc);
create index if not exists email_log_lead_id_idx on public.email_log (lead_id);
