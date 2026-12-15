-- Webstride Studios — store sent-email body text for dashboard history.
-- Run once in Supabase SQL Editor. Older rows keep body = null
-- (subject/recipient/date still show in Email history).
alter table public.email_log add column if not exists body text;
alter table public.email_log enable row level security;
create index if not exists email_log_to_email_idx on public.email_log (lower(to_email));
create index if not exists email_log_lead_id_idx on public.email_log (lead_id);
