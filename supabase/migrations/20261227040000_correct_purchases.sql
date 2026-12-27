create function private.patch_function(target text, changes text[][], is_replaced boolean default false) returns void
language plpgsql set search_path = ''
as $$
declare
  found_function regprocedure := patch_function.target::regprocedure;
  definition text := pg_get_functiondef(found_function);
begin
  for place in 1 .. array_length(patch_function.changes, 1) loop
    if strpos(definition, changes[place][1]) = 0 then
      raise exception 'The function % changed: % is not in it', target, changes[place][1];
    end if;
    definition := replace(definition, changes[place][1], changes[place][2]);
  end loop;
  if patch_function.is_replaced then
    execute 'drop function ' || found_function;
  end if;
  execute definition;
end
$$;

insert into private.draft_forms (form_name, roles) values
  ('purchase_correction', '{fabric_warehouse,cutting,finance}');

alter table public.fabric_lots drop constraint fabric_lots_purchase_id_fabric_colorway_id_key;

select private.patch_function('private.fabric_purchase_lines(uuid, boolean)', array[
  [
    '''quantity'', lots.quantity,',
    '''quantity'', lots.quantity,
      ''used'', (select stock.quantity - stock.remaining from private.fabric_stock as stock where stock.lot_id = lots.id),'
  ]
]);
select private.patch_function('private.supply_purchase_lines(uuid, boolean)', array[
  [
    '''quantity'', lots.quantity,',
    '''quantity'', lots.quantity,
      ''used'', (select stock.quantity - stock.remaining from private.supply_stock as stock where stock.lot_id = lots.id),'
  ]
]);
select private.patch_function('public.get_purchase(uuid)', array[
  ['supplier_name text,', 'supplier_id uuid, supplier_name text,'],
  ['can_price boolean,', 'can_price boolean, can_correct boolean,'],
  [
    '    purchase.document_number,
',
    '    purchase.document_number,
    purchase.supplier_id,
'
  ],
  [
    '    case purchase.kind
      when ''fabric'' then private.fabric',
    '    private.may_correct_purchase(purchase),
    case purchase.kind
      when ''fabric'' then private.fabric'
  ]
], true);

create function private.may_correct_purchase(purchase public.purchases) returns boolean
language sql stable set search_path = ''
as $$
  select purchase.voided_at is null
    and private.sees_price(purchase.brand_id, purchase.created_by)
    and (
      private.own_void_until(purchase.created_by, purchase.created_at) is not null
      or private.holds_permission(purchase.brand_id, 'void_transaction')
    )
    and (
      purchase.payment <> 'opening'
      or purchase.brand_id in (select private.brand_ids_with_role(private.opening_roles(purchase.kind)))
    )
$$;

create function private.correct_fabric_lots(purchase_id uuid, lines jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  if exists (
    select from public.fabric_lots as lots
    join private.fabric_stock as stock on stock.lot_id = lots.id
    join jsonb_to_recordset(correct_fabric_lots.lines) as given (lot_id uuid, quantity numeric)
      on given.lot_id = lots.id
    where round(given.quantity, 2) < stock.quantity - stock.remaining
  ) then
    raise exception 'More of this was already used' using errcode = 'PC008';
  end if;

  delete from public.fabric_lots as lots
  using jsonb_to_recordset(correct_fabric_lots.lines) as given (lot_id uuid, quantity numeric)
  where lots.id = given.lot_id and lots.purchase_id = correct_fabric_lots.purchase_id and given.quantity = 0;

  update public.fabric_lots as lots set
    quantity = given.quantity,
    unit_price = given.unit_price,
    total_price = round(round(given.quantity, 2) * given.unit_price)
  from jsonb_to_recordset(correct_fabric_lots.lines) as given (lot_id uuid, quantity numeric, unit_price bigint)
  where lots.id = given.lot_id and lots.purchase_id = correct_fabric_lots.purchase_id
    and (lots.quantity, lots.unit_price) is distinct from (round(given.quantity, 2), given.unit_price);
end
$$;

create function private.correct_supply_lots(purchase_id uuid, lines jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  if exists (
    select from public.supply_lots as lots
    join private.supply_stock as stock on stock.lot_id = lots.id
    join jsonb_to_recordset(correct_supply_lots.lines) as given (lot_id uuid, quantity numeric)
      on given.lot_id = lots.id
    where round(given.quantity, 2) < stock.quantity - stock.remaining
  ) then
    raise exception 'More of this was already used' using errcode = 'PC008';
  end if;

  delete from public.supply_lots as lots
  using jsonb_to_recordset(correct_supply_lots.lines) as given (lot_id uuid, quantity numeric)
  where lots.id = given.lot_id and lots.purchase_id = correct_supply_lots.purchase_id and given.quantity = 0;

  update public.supply_lots as lots set
    quantity = given.quantity,
    total_price = coalesce(given.total_price, round(round(given.quantity, 2) * given.unit_price))
  from jsonb_to_recordset(correct_supply_lots.lines) as given (
    lot_id uuid, quantity numeric, unit_price bigint, total_price bigint
  )
  where lots.id = given.lot_id and lots.purchase_id = correct_supply_lots.purchase_id
    and (lots.quantity, lots.total_price) is distinct from (
      round(given.quantity, 2), coalesce(given.total_price, round(round(given.quantity, 2) * given.unit_price))
    );
end
$$;

create function public.correct_purchase(
  purchase_id uuid,
  lines jsonb,
  reason text,
  supplier_id uuid default null,
  due_date date default null,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  purchase public.purchases;
  debt private.payable_balances;
  new_total bigint;
begin
  select * into purchase from public.purchases
  where purchases.id = correct_purchase.purchase_id
  for update;
  perform from public.payables
  where payables.source_type = 'purchase' and payables.source_id = purchase.id
  for update;

  perform private.require_purchase_reader(purchase);
  if purchase.voided_at is not null then
    raise exception 'This purchase was already voided' using errcode = 'PC002';
  end if;
  perform private.require_void(
    purchase.brand_id, purchase.created_by, purchase.created_at, correct_purchase.reason
  );
  if not private.may_correct_purchase(purchase) then
    raise exception 'This purchase is corrected by someone else' using errcode = '42501';
  end if;

  if exists (
    select
    from jsonb_to_recordset(correct_purchase.lines) as given (lot_id uuid)
    left join (
      select fabric_lots.id, fabric_lots.purchase_id from public.fabric_lots
      union all
      select supply_lots.id, supply_lots.purchase_id from public.supply_lots
    ) as lots on lots.id = given.lot_id and lots.purchase_id = purchase.id
    where lots.id is null
  ) then
    raise exception 'This lot belongs to another purchase' using errcode = '42501';
  end if;
  if exists (
    select
    from jsonb_to_recordset(correct_purchase.lines) as given (
      lot_id uuid, quantity numeric, unit_price bigint, total_price bigint
    )
    left join public.fabric_lots on fabric_lots.id = given.lot_id
    left join public.supply_lots on supply_lots.id = given.lot_id
    where given.quantity <> 0
      and coalesce(given.unit_price, given.total_price, 0) < 1
      and (
        num_nonnulls(given.unit_price, given.total_price) > 0
        or coalesce(fabric_lots.total_price, supply_lots.total_price) is not null
      )
  ) then
    raise exception 'A price is above zero' using errcode = 'PC007';
  end if;

  if purchase.kind = 'fabric' then
    perform private.correct_fabric_lots(purchase.id, correct_purchase.lines);
  else
    perform private.correct_supply_lots(purchase.id, correct_purchase.lines);
  end if;
  if not exists (
    select from public.fabric_lots where fabric_lots.purchase_id = purchase.id
    union all
    select from public.supply_lots where supply_lots.purchase_id = purchase.id
  ) then
    raise exception 'A purchase keeps at least one item' using errcode = 'PC009';
  end if;
  select sum(lots.total_price) into new_total from (
    select fabric_lots.total_price from public.fabric_lots where fabric_lots.purchase_id = purchase.id
    union all
    select supply_lots.total_price from public.supply_lots where supply_lots.purchase_id = purchase.id
  ) as lots;

  update public.purchases as current_purchase set
    total_price = new_total,
    supplier_id = case
      when purchase.payment = 'opening' then null
      else coalesce(correct_purchase.supplier_id, purchase.supplier_id)
    end,
    due_date = case
      when purchase.payment = 'credit' then coalesce(correct_purchase.due_date, purchase.due_date)
    end,
    note = private.clean_text(correct_purchase.note)
  where current_purchase.id = purchase.id
  returning * into purchase;

  if purchase.payment = 'cash' then
    insert into public.cash_movements (
      brand_id, cash_account_id, amount, occurred_on, document_number, source_type, source_id
    )
    select
      purchase.brand_id,
      purchase.cash_account_id,
      -purchase.total_price - paid.amount,
      (now() at time zone 'Asia/Jakarta')::date,
      purchase.document_number,
      'purchase',
      purchase.id
    from (
      select sum(movements.amount)::bigint as amount
      from public.cash_movements as movements
      where movements.source_type = 'purchase' and movements.source_id = purchase.id
    ) as paid
    where -purchase.total_price <> paid.amount;
  elsif purchase.payment = 'credit' then
    select * into debt from private.payable_balances as balances
    where balances.source_type = 'purchase' and balances.source_id = purchase.id;
    if debt.paid > purchase.total_price then
      raise exception 'More of this debt was already paid' using errcode = 'PP004';
    end if;
    if debt.paid > 0 and debt.supplier_id <> purchase.supplier_id then
      raise exception 'A part of this debt was already paid' using errcode = 'PP005';
    end if;
    update public.payables as current_payable set
      amount = purchase.total_price,
      supplier_id = purchase.supplier_id,
      due_date = purchase.due_date
    where current_payable.id = debt.id;
  end if;

  perform private.finish_draft(correct_purchase.draft_id, correct_purchase.editing_key);
end
$$;

create function public.correct_opening_payable(
  payable_id uuid, document_number text, amount bigint, due_date date, reason text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  debt public.payables;
begin
  select * into debt from public.payables
  where payables.id = correct_opening_payable.payable_id and payables.source_type is null
  for update;
  perform private.require_money(debt.brand_id);
  if debt.voided_at is not null then
    raise exception 'This was already voided' using errcode = 'WP005';
  end if;
  perform private.require_void(debt.brand_id, debt.created_by, debt.created_at, correct_opening_payable.reason);
  if exists (
    select from private.payable_balances as balances
    where balances.id = debt.id and balances.paid > correct_opening_payable.amount
  ) then
    raise exception 'More of this debt was already paid' using errcode = 'PP004';
  end if;

  update public.payables as current_payable set
    document_number = trim(correct_opening_payable.document_number),
    amount = correct_opening_payable.amount,
    due_date = correct_opening_payable.due_date
  where current_payable.id = debt.id;
end
$$;

drop function private.patch_function;
revoke execute on all functions in schema private from public, anon;
revoke execute on function
  public.get_purchase,
  public.correct_purchase,
  public.correct_opening_payable
from public, anon;
grant execute on function
  public.get_purchase,
  public.correct_purchase,
  public.correct_opening_payable
to authenticated;
