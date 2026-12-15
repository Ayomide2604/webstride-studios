-- Webstride Studios — lead archive/delete migration
-- Run once in Supabase SQL Editor after leads.sql and admin.sql.
-- Archiving is a soft-hide: archived_at is set when a lead is archived
-- and cleared (null) when it is unarchived. Active leads have
-- archived_at = null. Deleting a lead is permanent; email_log rows
-- survive with lead_id set to null (FK from admin.sql).

alter table public.leads add column if not exists archived_at timestamptz;

-- RLS stays on with no public policies (set in leads.sql); re-assert
-- here so this migration is safe to run on its own.
alter table public.leads enable row level security;

create index if not exists leads_archived_at_idx on public.leads (archived_at);
create index if not exists leads_active_created_at_idx
  on public.leads (created_at desc) where archived_at is null;
