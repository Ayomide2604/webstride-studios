-- Webstride Studios — bookkeeping referential integrity.
-- Run once in Supabase SQL Editor (after invoices.sql).
-- Fixes: deleting a transaction left its paid invoice/receipt behind
-- (FK only nulled invoices.transaction_id). The API now cascades in
-- code; these RPCs make the cascades ATOMIC. Without this SQL the API
-- falls back to the same steps sequentially (fail-soft).
-- Existing FKs (verified in earlier migrations, all ON DELETE SET NULL):
--   transactions.lead_id, invoices.lead_id, invoices.recurring_id,
--   invoices.transaction_id, recurring_payments.lead_id, email_log.lead_id
-- email_log rows are always KEPT (a sent receipt is history).

-- One transaction can belong to at most one invoice.
create unique index if not exists invoices_transaction_id_uidx
  on public.invoices (transaction_id) where transaction_id is not null;
create index if not exists invoices_paid_idx
  on public.invoices (status, paid_at desc) where status = 'paid';

-- Paid must at least carry a paid_at. NOT VALID so pre-existing rows
-- don't block the migration; validate after reconciliation repair:
--   alter table public.invoices validate constraint invoices_paid_at_ck;
do $$ begin
  alter table public.invoices add constraint invoices_paid_at_ck
    check (status <> 'paid' or paid_at is not null) not valid;
exception when duplicate_object then null; end $$;

-- Roll a recurring payment back when its latest paid invoice reverses.
create or replace function public.ws_rollback_recurring(p_inv public.invoices)
returns void language plpgsql security definer set search_path = public as $$
declare v_prev timestamptz; v_later int; v_next date;
begin
  if p_inv.recurring_id is null then return; end if;
  select count(*) into v_later from public.invoices
   where recurring_id = p_inv.recurring_id and status = 'paid'
     and id <> p_inv.id and paid_at > p_inv.paid_at;
  if v_later > 0 then return; end if;
  select max(paid_at) into v_prev from public.invoices
   where recurring_id = p_inv.recurring_id and status = 'paid' and id <> p_inv.id;
  select next_due_date into v_next from public.recurring_payments
   where id = p_inv.recurring_id;
  update public.recurring_payments set
    last_paid_at = v_prev,
    next_due_date = coalesce(p_inv.due_date, (v_next - interval '1 month')::date),
    updated_at = now()
  where id = p_inv.recurring_id;
end $$;

-- Delete transaction -> revert linked paid invoice(s) to sent/overdue,
-- clear paid_at/payment_method/receipt_sent_at, roll recurring back.
create or replace function public.ws_delete_transaction(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_inv public.invoices; v_reverted jsonb := '[]'::jsonb;
begin
  if not exists (select 1 from public.transactions where id = p_id) then
    raise exception 'Transaction not found.';
  end if;
  for v_inv in select * from public.invoices where transaction_id = p_id loop
    if v_inv.status = 'paid' then
      perform public.ws_rollback_recurring(v_inv);
      update public.invoices set status = 'sent', paid_at = null,
        payment_method = null, receipt_sent_at = null,
        transaction_id = null, updated_at = now()
      where id = v_inv.id;
      v_reverted := v_reverted || jsonb_build_object(
        'id', v_inv.id, 'invoice_number', v_inv.invoice_number);
    else
      update public.invoices set transaction_id = null, updated_at = now()
      where id = v_inv.id;
    end if;
  end loop;
  delete from public.transactions where id = p_id;
  return jsonb_build_object('deleted', p_id, 'revertedInvoices', v_reverted);
end $$;

-- Delete invoice (incl. paid) -> delete linked transaction, roll back.
create or replace function public.ws_delete_invoice(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_inv public.invoices;
begin
  select * into v_inv from public.invoices where id = p_id;
  if not found then raise exception 'Invoice not found.'; end if;
  if v_inv.status = 'paid' then perform public.ws_rollback_recurring(v_inv); end if;
  delete from public.invoices where id = p_id;
  if v_inv.transaction_id is not null then
    delete from public.transactions where id = v_inv.transaction_id;
  end if;
  return jsonb_build_object('deleted', p_id,
    'deletedTransaction', v_inv.transaction_id);
end $$;

-- Void invoice (incl. paid) -> delete linked transaction, roll back.
create or replace function public.ws_void_invoice(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_inv public.invoices; v_out public.invoices;
begin
  select * into v_inv from public.invoices where id = p_id;
  if not found then raise exception 'Invoice not found.'; end if;
  if v_inv.status = 'paid' then perform public.ws_rollback_recurring(v_inv); end if;
  update public.invoices set status = 'void', paid_at = null,
    payment_method = null, receipt_sent_at = null,
    transaction_id = null, updated_at = now()
  where id = p_id returning * into v_out;
  if v_inv.transaction_id is not null then
    delete from public.transactions where id = v_inv.transaction_id;
  end if;
  return jsonb_build_object('invoice', to_jsonb(v_out),
    'deletedTransaction', v_inv.transaction_id);
end $$;

revoke all on function public.ws_rollback_recurring(public.invoices) from public, anon, authenticated;
revoke all on function public.ws_delete_transaction(uuid) from public, anon, authenticated;
revoke all on function public.ws_delete_invoice(uuid) from public, anon, authenticated;
revoke all on function public.ws_void_invoice(uuid) from public, anon, authenticated;
grant execute on function public.ws_delete_transaction(uuid) to service_role;
grant execute on function public.ws_delete_invoice(uuid) to service_role;
grant execute on function public.ws_void_invoice(uuid) to service_role;

alter table public.invoices enable row level security;
alter table public.transactions enable row level security;
alter table public.recurring_payments enable row level security;
