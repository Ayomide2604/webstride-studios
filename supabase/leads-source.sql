-- Webstride Studios — lead source + business type migration
-- Run once in Supabase SQL Editor after leads.sql, admin.sql and
-- leads-archive.sql, BEFORE deploying the manual add/edit lead update.
-- source: where the lead came from ('contact_form' website submissions, 'outbound_email'
-- cold-outreach prospects, 'manual', 'other'). Existing rows are all
-- contact-form leads, so they are backfilled as 'contact_form', and
-- new contact-form inserts default to 'contact_form' too (the
-- dashboard manual add / prospect import sets its own source).
-- business_type: trade/category (e.g. plumbing, barbershop). The
-- contact form historically embedded this in the message text.

alter table public.leads add column if not exists source text default 'contact_form';
alter table public.leads add column if not exists business_type text;

update public.leads set source = 'contact_form' where source is null;

-- RLS stays on with no public policies (set in leads.sql); re-assert
-- here so this migration is safe to run on its own.
alter table public.leads enable row level security;

create index if not exists leads_source_idx on public.leads (source);
