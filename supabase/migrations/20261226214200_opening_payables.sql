insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, 'opening_payable', 'UL' from public.brands
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id and taken.prefix = 'UL'
);

insert into private.draft_forms (form_name, roles, only_money_roles) values ('opening_payables', '{finance}', true);

alter table public.payables
  alter column source_type drop not null,
  alter column source_id drop not null,
  add constraint payables_source_check check (num_nulls(source_type, source_id) in (0, 2)),
  add constraint payables_document_number_check check (length(document_number) between 1 and 50);

create unique index payables_opening_number_key
on public.payables (brand_id, supplier_id, lower(document_number))
where source_type is null and voided_at is null;

create function public.record_opening_payables(
  brand_id uuid,
  lines jsonb,
  new_suppliers jsonb default '[]',
  draft_id uuid default null,
  editing_key uuid default null
) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  line record;
  added integer := 0;
begin
  perform private.require_money(record_opening_payables.brand_id);

  insert into public.suppliers (id, brand_id, name)
  select added_supplier.id, record_opening_payables.brand_id, trim(added_supplier.name)
  from jsonb_to_recordset(record_opening_payables.new_suppliers) as added_supplier (id uuid, name text);

  for line in
    select entry.* from jsonb_to_recordset(record_opening_payables.lines) as entry (
      supplier_id uuid, document_number text, incurred_on date, due_date date, amount bigint
    )
  loop
    perform private.require_past(line.incurred_on);
    insert into public.payables (brand_id, supplier_id, amount, incurred_on, due_date, document_number)
    values (
      record_opening_payables.brand_id,
      line.supplier_id,
      line.amount,
      line.incurred_on,
      line.due_date,
      coalesce(
        private.clean_text(line.document_number),
        private.next_document_number(record_opening_payables.brand_id, 'opening_payable')
      )
    );
    added := added + 1;
  end loop;
  if added = 0 then
    raise exception 'Nothing is owed here' using errcode = 'PP001';
  end if;

  perform private.finish_draft(record_opening_payables.draft_id, record_opening_payables.editing_key);
  return added;
end
$$;

create function private.debt_payments(payable_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', payments.id,
      'document_number', payments.document_number,
      'paid_on', payments.paid_on,
      'amount', items.amount
    )
    order by payments.paid_on, payments.created_at
  ), '[]')
  from public.payable_payment_items as items
  join public.payable_payments as payments on payments.id = items.payable_payment_id
  where items.payable_id = debt_payments.payable_id and payments.voided_at is null
$$;

create function public.get_opening_payable(payable_id uuid) returns table (
  id uuid,
  supplier_id uuid,
  supplier_name text,
  document_number text,
  amount bigint,
  paid bigint,
  remaining bigint,
  incurred_on date,
  due_date date,
  created_at timestamptz,
  created_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_void boolean,
  own_void_until timestamptz,
  payments jsonb
)
language sql stable security definer set search_path = ''
as $$
  select
    debts.id,
    debts.supplier_id,
    suppliers.name,
    debts.document_number,
    debts.amount,
    debts.paid,
    debts.remaining,
    debts.incurred_on,
    debts.due_date,
    debts.created_at,
    private.staff_name(debts.created_by),
    debts.voided_at,
    private.staff_name(debts.voided_by),
    debts.void_reason,
    debts.voided_at is null and (
      private.own_void_until(debts.created_by, debts.created_at) is not null
      or private.holds_permission(debts.brand_id, 'void_transaction')
    ),
    case when debts.voided_at is null then private.own_void_until(debts.created_by, debts.created_at) end,
    private.debt_payments(debts.id)
  from private.payable_balances as debts
  join public.suppliers on suppliers.id = debts.supplier_id
  where debts.id = get_opening_payable.payable_id
    and debts.source_type is null
    and debts.brand_id in (select private.money_brand_ids())
$$;

create function public.void_opening_payable(payable_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  debt public.payables;
  given_reason text;
begin
  select * into debt from public.payables
  where payables.id = void_opening_payable.payable_id and payables.source_type is null
  for update;
  perform private.require_money(debt.brand_id);
  if debt.voided_at is not null then
    raise exception 'This was already voided' using errcode = 'WP005';
  end if;
  given_reason := private.require_void(debt.brand_id, debt.created_by, debt.created_at, void_opening_payable.reason);
  if exists (
    select from private.payable_balances as balances where balances.id = debt.id and balances.paid > 0
  ) then
    raise exception 'A part of this debt was already paid' using errcode = 'PP003';
  end if;

  update public.payables as current_payable set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_payable.id = debt.id;
end
$$;

grant execute on function
  public.record_opening_payables(uuid, jsonb, jsonb, uuid, uuid),
  public.get_opening_payable(uuid),
  public.void_opening_payable(uuid, text)
to authenticated;
