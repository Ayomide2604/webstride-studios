-- Webstride Studios — invoices, receipts + recurring payments migration
-- Run once in Supabase SQL Editor after leads.sql + admin.sql + bookkeeping.sql.
-- Invoices are created/sent from the /v1 Bookkeeping tab. Marking an invoice
-- (or a recurring payment) paid logs an income row in `transactions` and
-- automatically emails the client a branded receipt via Resend.
-- gst_rate is a PERCENT (0 = no GST charged, 5 = 5% GST).

create extension if not exists pgcrypto;

-- Recurring first: invoices.recurring_id references it.
create table if not exists public.recurring_payments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  client_name text not null default '',
  client_email text,
  description text not null default '',
  amount numeric(12,2) not null check (amount >= 0),
  gst_rate numeric(5,2) not null default 0 check (gst_rate >= 0 and gst_rate <= 100),
  interval text not null default 'monthly' check (interval in ('monthly')),
  next_due_date date not null default current_date,
  active boolean not null default true,
  last_paid_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.recurring_payments enable row level security;
create index if not exists recurring_payments_next_due_idx
  on public.recurring_payments (next_due_date) where active;
create index if not exists recurring_payments_lead_id_idx
  on public.recurring_payments (lead_id);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  lead_id uuid references public.leads(id) on delete set null,
  recurring_id uuid references public.recurring_payments(id) on delete set null,
  client_name text not null default '',
  client_email text,
  description text not null default '',
  line_items jsonb not null default '[]'::jsonb,
  subtotal numeric(12,2) not null default 0 check (subtotal >= 0),
  gst_rate numeric(5,2) not null default 0 check (gst_rate >= 0 and gst_rate <= 100),
  gst_amount numeric(12,2) not null default 0 check (gst_amount >= 0),
  total numeric(12,2) not null default 0 check (total >= 0),
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'paid', 'overdue', 'void')),
  issue_date date not null default current_date,
  due_date date,
  paid_at timestamptz,
  payment_method text,
  receipt_sent_at timestamptz,
  transaction_id uuid references public.transactions(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- RLS ON, no public policies: only the server (service_role) can access.
alter table public.invoices enable row level security;
create index if not exists invoices_status_idx on public.invoices (status);
create index if not exists invoices_due_date_idx on public.invoices (due_date);
create index if not exists invoices_lead_id_idx on public.invoices (lead_id);
create index if not exists invoices_recurring_id_idx on public.invoices (recurring_id);
create index if not exists invoices_created_at_idx on public.invoices (created_at desc);
