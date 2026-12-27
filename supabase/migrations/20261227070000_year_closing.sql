create function private.patch_function(target text, changes text[][], is_replaced boolean default false) returns void
language plpgsql set search_path = ''
as $$
declare
  found_function regprocedure := case
    when strpos(patch_function.target, '(') > 0 then patch_function.target::regprocedure
    else patch_function.target::regproc::oid::regprocedure
  end;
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

create function private.shown_code(product_model_id uuid) returns text
language sql stable set search_path = ''
as $$
  select models.code || coalesce(' (' || private.period_label(models.id) || ')', '')
  from public.product_models as models where models.id = shown_code.product_model_id
$$;

grant execute on function private.period_label(uuid), private.shown_code(uuid) to authenticated;

create function private.shown_order_code(work_order_id uuid) returns text
language sql stable set search_path = ''
as $$
  select orders.code || case
    when exists (
      select from public.work_orders as twins
      where twins.brand_id = orders.brand_id and twins.code = orders.code
        and twins.fiscal_period_id <> orders.fiscal_period_id and twins.voided_at is null
    ) or exists (
      select from public.product_models as twins
      where twins.brand_id = orders.brand_id and twins.code = orders.code
        and twins.fiscal_period_id <> orders.fiscal_period_id and twins.voided_at is null
    ) then ' (' || right(periods.name, 2) || ')'
    else ''
  end
  from public.work_orders as orders
  join public.fiscal_periods as periods on periods.id = orders.fiscal_period_id
  where orders.id = shown_order_code.work_order_id
$$;

create function private.fiscal_period_on(brand_id uuid, day date) returns uuid
language sql set search_path = ''
as $$
  select coalesce(
    (
      select periods.id from public.fiscal_periods as periods
      where periods.brand_id = fiscal_period_on.brand_id and periods.ends_on >= fiscal_period_on.day
      order by periods.ends_on
      limit 1
    ),
    private.current_fiscal_period(fiscal_period_on.brand_id)
  )
$$;

create function private.period_codes(fiscal_period_id uuid) returns integer
language sql stable set search_path = ''
as $$
  select count(*)::integer from (
    select from public.product_models as models
    where models.fiscal_period_id = period_codes.fiscal_period_id and models.voided_at is null
    union all
    select from private.work_order_details as orders
    where orders.fiscal_period_id = period_codes.fiscal_period_id and orders.status = 'uncut'
  ) as numbered
$$;

create function private.is_period_used(fiscal_period_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.product_models as models where models.fiscal_period_id = is_period_used.fiscal_period_id
  ) or exists (
    select from public.work_orders as orders where orders.fiscal_period_id = is_period_used.fiscal_period_id
  )
$$;

create function private.next_period_name(name text) returns text
language sql stable set search_path = ''
as $$
  select greatest(
    next_period_name.name::integer + 1,
    extract(year from now() at time zone 'Asia/Jakarta')::integer
  )::text
$$;

create function public.list_fiscal_periods(brand_id uuid) returns table (
  id uuid, name text, starts_on date, ends_on date, codes integer, uncut_orders integer, next_name text, can_reopen boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_owner(list_fiscal_periods.brand_id);

  return query
  select
    periods.id,
    periods.name,
    periods.starts_on,
    periods.ends_on,
    private.period_codes(periods.id),
    (
      select count(*)::integer from private.work_order_details as orders
      where orders.fiscal_period_id = periods.id and orders.status = 'uncut'
    ),
    case when periods.ends_on is null then private.next_period_name(periods.name) end,
    periods.ends_on is null and not private.is_period_used(periods.id)
      and exists (
        select from public.fiscal_periods as earlier
        where earlier.brand_id = periods.brand_id and earlier.ends_on is not null
      )
  from public.fiscal_periods as periods
  where periods.brand_id = list_fiscal_periods.brand_id
  order by periods.name desc;
end
$$;

create function public.close_fiscal_period(fiscal_period_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  closed public.fiscal_periods;
  today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  select * into closed from public.fiscal_periods as periods
  where periods.id = close_fiscal_period.fiscal_period_id
  for update;
  perform private.require_owner(closed.brand_id);
  if closed.ends_on is not null then
    raise exception 'This period is closed already' using errcode = 'FP001';
  end if;
  if not private.is_period_used(closed.id) then
    raise exception 'This period has no codes yet' using errcode = 'FP002';
  end if;

  update public.fiscal_periods as periods set ends_on = today where periods.id = closed.id;
  insert into public.fiscal_periods (brand_id, name, starts_on)
  values (closed.brand_id, private.next_period_name(closed.name), today);
end
$$;

create function public.reopen_fiscal_period(fiscal_period_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  opened public.fiscal_periods;
begin
  select * into opened from public.fiscal_periods as periods
  where periods.id = reopen_fiscal_period.fiscal_period_id
  for update;
  perform private.require_owner(opened.brand_id);
  if opened.ends_on is not null or private.is_period_used(opened.id) then
    raise exception 'The new period has codes already' using errcode = 'FP003';
  end if;
  if not exists (
    select from public.fiscal_periods as earlier
    where earlier.brand_id = opened.brand_id and earlier.ends_on is not null
  ) then
    raise exception 'There is no closed period' using errcode = 'FP003';
  end if;

  delete from public.fiscal_periods as periods where periods.id = opened.id;
  update public.fiscal_periods as periods set ends_on = null
  where periods.id = (
    select earlier.id from public.fiscal_periods as earlier
    where earlier.brand_id = opened.brand_id
    order by earlier.name desc
    limit 1
  );
end
$$;

revoke execute on function
  public.list_fiscal_periods(uuid), public.close_fiscal_period(uuid), public.reopen_fiscal_period(uuid)
from public, anon;
grant execute on function
  public.list_fiscal_periods(uuid), public.close_fiscal_period(uuid), public.reopen_fiscal_period(uuid)
to authenticated;

create function private.patch_view(target regclass, changes text[][], options text default '') returns void
language plpgsql set search_path = ''
as $$
declare
  definition text := pg_get_viewdef(patch_view.target);
begin
  for place in 1 .. array_length(patch_view.changes, 1) loop
    if strpos(definition, changes[place][1]) = 0 then
      raise exception 'The view % changed: % is not in it', target, changes[place][1];
    end if;
    definition := replace(definition, changes[place][1], changes[place][2]);
  end loop;
  execute format('create or replace view %s %s as %s', patch_view.target, patch_view.options, definition);
end
$$;

select private.patch_view('private.sewing_card_details', array[
  ['models.code AS model_code', 'private.shown_code(models.id) AS model_code']
], 'with (security_invoker = true)');
select private.patch_view('private.pay_items', array[
  ['models.code AS detail', 'private.shown_code(models.id) AS detail'],
  ['models.code AS title', 'private.shown_code(models.id) AS title'],
  ['concat_ws('' ''::text, models.code, sizes.name) AS detail', 'concat_ws('' ''::text, private.shown_code(models.id), sizes.name) AS detail'],
  ['dues.code AS title', 'private.shown_code(dues.product_model_id) AS title']
]);
select private.patch_view('private.wage_correction_dues', array[
  ['concat_ws('' ''::text, models.code, sizes.name) AS detail', 'concat_ws('' ''::text, private.shown_code(models.id), sizes.name) AS detail'],
  ['            models.code,', '            private.shown_code(models.id),']
]);
select private.patch_view('private.record_names', array[
  ['product_models.code AS name', 'private.shown_code(product_models.id) AS name'],
  ['concat_ws('' ''::text, models.code, items.color_name, items.size_name) AS name',
   'concat_ws('' ''::text, private.shown_code(models.id), items.color_name, items.size_name) AS name'],
  ['models.code AS name', 'private.shown_code(models.id) AS name'],
  ['work_orders.code AS name', 'private.shown_order_code(work_orders.id) AS name']
]);
select private.patch_view('private.searchable_records', array[
  ['orders.code AS title', 'private.shown_order_code(orders.id) AS title']
]);

select private.patch_function('public.record_past_model', array[
  ['private.current_fiscal_period(record_past_model.brand_id)', 'private.fiscal_period_on(record_past_model.brand_id, record_past_model.cut_on)']
]);
select private.patch_function('public.get_cutting', array[
  ['''code'', model.code,', '''code'', private.shown_code(model.id),']
]);
select private.patch_function('public.get_finishing_batch', array[
  ['''model_code'', models.code,', '''model_code'', private.shown_code(models.id),']
]);
select private.patch_function('public.get_model_to_sew', array[
  ['    model.code,', '    private.shown_code(model.id),']
]);
select private.patch_function('public.get_production_receipt', array[
  [
    '    model.code,',
    '    model.code || (
      select '' · '' || right(periods.name, 2) from public.fiscal_periods as periods where periods.id = model.fiscal_period_id
    ),'
  ]
]);
select private.patch_function('public.list_finishing_batches', array[
  ['string_agg(distinct models.code, '', '')', 'string_agg(distinct private.shown_code(models.id), '', '')']
]);
select private.patch_function('public.list_finishing_defects', array[
  ['models.code as model_code', 'private.shown_code(models.id) as model_code']
]);
select private.patch_function('public.list_finishing_rates', array[
  ['models.code as model_code', 'private.shown_code(models.id) as model_code']
]);
select private.patch_function('public.list_finishing_work', array[
  ['models.code as model_code', 'private.shown_code(models.id) as model_code']
]);
select private.patch_function('public.list_models_for_supplies', array[
  ['    models.code,', '    private.shown_code(models.id),']
]);
select private.patch_function('public.list_models_to_card', array[
  ['select models.id, models.code,', 'select models.id, private.shown_code(models.id),']
]);
select private.patch_function('public.list_models_to_sew', array[
  ['      models.code,', '      private.shown_code(models.id) as code,']
]);
select private.patch_function('public.list_pay_items', array[
  ['coalesce(cards.model_code, models.code)', 'coalesce(cards.model_code, private.shown_code(models.id))']
]);
select private.patch_function('public.list_payroll_cuts', array[
  ['paid.wage_payment_id, models.code,', 'paid.wage_payment_id, private.shown_code(models.id),']
]);
select private.patch_function('public.list_supply_usages', array[
  ['models.code as model_code', 'private.shown_code(models.id) as model_code']
]);
select private.patch_function('public.list_work_orders', array[
  ['    sorted.code,
    sorted.ordered_on,', '    private.shown_order_code(sorted.id),
    sorted.ordered_on,']
]);

drop function private.patch_view(regclass, text[], text);
drop function private.patch_function(text, text[], boolean);
