create function private.is_twin(created_by uuid, created_at timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select is_twin.created_at > now() - interval '5 minutes'
    and is_twin.created_by is distinct from (select private.current_staff_id());
$$;

create function private.refuse_twin()
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Someone else just recorded the same' using errcode = 'TW001';
end;
$$;

create function private.refuse_twin_movement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select from public.cash_advance_movements as twin
    where twin.brand_id = new.brand_id
      and twin.worker_id is not distinct from new.worker_id
      and twin.staff_salary_id is not distinct from new.staff_salary_id
      and twin.kind = new.kind
      and twin.amount = new.amount
      and twin.occurred_on = new.occurred_on
      and twin.voided_at is null
      and private.is_twin(twin.created_by, twin.created_at)
  ) then
    perform private.refuse_twin();
  end if;
  return new;
end;
$$;

create trigger refuse_twin before insert on public.cash_advance_movements
for each row when (new.kind in ('advance', 'repayment') and num_nonnulls(new.wage_payment_id, new.salary_payment_id) = 0)
execute function private.refuse_twin_movement();

create function private.refuse_twin_adjustment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select from public.pay_adjustments as twin
    where twin.worker_id = new.worker_id
      and twin.direction = new.direction
      and twin.amount = new.amount
      and twin.occurred_on = new.occurred_on
      and twin.voided_at is null
      and private.is_twin(twin.created_by, twin.created_at)
  ) then
    perform private.refuse_twin();
  end if;
  return new;
end;
$$;

create trigger refuse_twin before insert on public.pay_adjustments
for each row execute function private.refuse_twin_adjustment();

create function private.refuse_twin_order()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (
    select from public.work_orders as twin
    where twin.cutter_id = new.cutter_id
      and twin.id <> new.id
      and twin.main_fabric_id = new.main_fabric_id
      and twin.ordered_on = new.ordered_on
      and twin.pattern_code is not distinct from new.pattern_code
      and twin.change_note is not distinct from new.change_note
      and twin.voided_at is null
      and private.is_twin(twin.created_by, twin.created_at)
  ) then
    perform private.refuse_twin();
  end if;
  return new;
end;
$$;

create trigger refuse_twin before insert on public.work_orders
for each row execute function private.refuse_twin_order();

create function private.refuse_twin_bundles(product_model_id uuid, bundles jsonb)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if exists (
    select from jsonb_to_recordset(refuse_twin_bundles.bundles) as bundle (size_id uuid, quantity integer)
    group by bundle.size_id
    having sum(bundle.quantity) > coalesce((
      select sum(uncarded.remaining) from private.uncarded_results as uncarded
      where uncarded.product_model_id = refuse_twin_bundles.product_model_id and uncarded.size_id = bundle.size_id
    ), 0)
  ) and exists (
    select from (
      select cards.id, cards.size_id, cards.created_at, cards.created_by, sum(items.quantity) as quantity
      from public.sewing_cards as cards
      join public.sewing_card_items as items on items.sewing_card_id = cards.id
      where cards.product_model_id = refuse_twin_bundles.product_model_id and cards.voided_at is null
      group by cards.id
    ) as made
    where private.is_twin(made.created_by, made.created_at)
    group by made.created_at, made.created_by
    having array_agg(made.size_id || ' ' || made.quantity order by made.size_id, made.quantity) = (
      select array_agg(bundle.size_id || ' ' || bundle.quantity order by bundle.size_id, bundle.quantity)
      from jsonb_to_recordset(refuse_twin_bundles.bundles) as bundle (size_id uuid, quantity bigint)
    )
  ) then
    perform private.refuse_twin();
  end if;
end;
$$;

do $$
begin
  execute replace(
    pg_get_functiondef('public.record_doubleco_bundles(uuid, date, jsonb)'::regprocedure),
    'perform private.add_doubleco_pieces(model, sized);',
    'perform private.refuse_twin_bundles(model.id, sized);
  perform private.add_doubleco_pieces(model, sized);'
  );
end
$$;
