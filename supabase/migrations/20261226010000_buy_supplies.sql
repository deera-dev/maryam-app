create function public.buy_supplies(
  purchase_id uuid,
  brand_id uuid,
  supplier_id uuid,
  purchased_on date,
  lines jsonb,
  payment public.purchase_payment,
  new_supplies jsonb default '[]',
  cash_account_id uuid default null,
  due_date date default null,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  purchase_number text;
begin
  perform private.require_brand(buy_supplies.brand_id, '{}');

  insert into public.supplies (id, brand_id, supply_type_id, name, unit)
  select added.id, buy_supplies.brand_id, added.supply_type_id, trim(added.name), added.unit
  from jsonb_to_recordset(buy_supplies.new_supplies) as added (
    id uuid, supply_type_id uuid, name text, unit public.supply_unit
  );

  perform from public.supplies
  where supplies.id in (
    select line.supply_id from jsonb_to_recordset(buy_supplies.lines) as line (supply_id uuid)
  )
  order by supplies.id
  for share;

  if exists (
    select from jsonb_to_recordset(buy_supplies.lines) as line (supply_id uuid)
    where not exists (
      select from public.supplies
      where supplies.id = line.supply_id and supplies.brand_id = buy_supplies.brand_id
    )
  ) then
    raise exception 'This supply belongs to another brand' using errcode = '42501';
  end if;

  purchase_number := private.add_purchase(
    buy_supplies.purchase_id,
    buy_supplies.brand_id,
    'supply',
    buy_supplies.supplier_id,
    buy_supplies.purchased_on,
    buy_supplies.payment,
    buy_supplies.cash_account_id,
    buy_supplies.due_date,
    (
      select coalesce(sum(line.total_price), 0)::bigint
      from jsonb_to_recordset(buy_supplies.lines) as line (total_price bigint)
    ),
    buy_supplies.note
  );

  insert into public.supply_lots (brand_id, purchase_id, supply_id, quantity, total_price)
  select
    buy_supplies.brand_id,
    buy_supplies.purchase_id,
    line.supply_id,
    sum(line.quantity),
    sum(line.total_price)
  from jsonb_to_recordset(buy_supplies.lines) as line (supply_id uuid, quantity numeric, total_price bigint)
  group by line.supply_id;

  perform private.finish_draft(buy_supplies.draft_id, buy_supplies.editing_key);
  return purchase_number;
end
$$;

grant execute on function public.buy_supplies(
  uuid, uuid, uuid, date, jsonb, public.purchase_payment, jsonb, uuid, date, text, uuid, uuid
) to authenticated;
