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

create table public.product_minimums (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null,
  size_id uuid not null,
  minimum_quantity integer not null check (minimum_quantity between 0 and 99999),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (product_model_id, size_id),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  foreign key (size_id, brand_id) references public.sizes (id, brand_id)
);
create index product_minimums_brand_id_idx on public.product_minimums (brand_id);
create index product_minimums_model_idx on public.product_minimums (product_model_id, brand_id);
create index product_minimums_size_idx on public.product_minimums (size_id, brand_id);
create index product_minimums_created_by_idx on public.product_minimums (created_by);

alter table public.product_minimums enable row level security;
grant select on public.product_minimums to authenticated;
create policy "stock readers read minimums of their brands" on public.product_minimums for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,cashier,finishing,finance}')));
create trigger write_audit_log after insert or update or delete on public.product_minimums
for each row execute function private.write_audit_log('product_model_id', 'size_id');

insert into private.history_parents (child_table, parent_table, roles) values
  ('product_minimums', 'product_models', '{distribution,cashier,finishing,finance}');
insert into private.history_tables (table_name, place, parts) values
  ('product_minimums', 'main', '{products}');
insert into private.draft_forms (form_name, roles) values
  ('product_minimums', '{}');

alter table public.brand_settings
  add column sewing_day_limit integer check (sewing_day_limit between 1 and 365);
grant update (sewing_day_limit) on public.brand_settings to authenticated;

create function private.model_minimums(brand_id uuid) returns table (
  product_model_id uuid, size_id uuid, minimum_quantity integer, quantity integer, is_low boolean
)
language sql stable set search_path = ''
as $$
  select
    minimums.product_model_id,
    minimums.size_id,
    minimums.minimum_quantity,
    stock.quantity,
    stock.is_stocked and stock.quantity <= minimums.minimum_quantity
  from public.product_minimums as minimums
  cross join lateral (
    select
      coalesce(sum(held.quantity) filter (where held.size_id = minimums.size_id), 0)::integer as quantity,
      count(*) > 0 as is_stocked
    from private.held_stock as held
    where held.product_model_id = minimums.product_model_id
  ) as stock
  where minimums.brand_id = model_minimums.brand_id
$$;

create function private.low_models(brand_id uuid) returns setof uuid
language sql stable set search_path = ''
as $$
  select distinct minimums.product_model_id
  from private.model_minimums(low_models.brand_id) as minimums
  join public.product_models as models on models.id = minimums.product_model_id
  where minimums.is_low and models.voided_at is null and models.archived_at is null
$$;

create function private.count_low_supplies(brand_id uuid) returns integer
language sql stable set search_path = ''
as $$
  select count(*)::integer
  from public.supplies
  cross join lateral (
    select coalesce(sum(lots.remaining), 0) as remaining from private.supply_stock as lots where lots.supply_id = supplies.id
  ) as stock
  where supplies.brand_id = count_low_supplies.brand_id
    and supplies.archived_at is null
    and private.supply_level(stock.remaining, supplies.minimum_quantity) <> 'enough'
$$;

create function private.is_late_card(brand_id uuid, status public.sewing_card_status, taken_on date) returns boolean
language sql stable set search_path = ''
as $$
  select is_late_card.status = 'at_sewer' and coalesce(
    (now() at time zone 'Asia/Jakarta')::date - is_late_card.taken_on > (
      select settings.sewing_day_limit from public.brand_settings as settings
      where settings.brand_id = is_late_card.brand_id
    ),
    false
  )
$$;

create function private.waiting_warnings(brand_id uuid) returns table (kind public.waiting_kind, amount integer)
language sql stable security definer set search_path = ''
as $$
  select warnings.kind, warnings.amount from (
    select 'low_goods'::public.waiting_kind as kind, (
      select count(*)::integer from private.low_models(waiting_warnings.brand_id)
    ) as amount
    where waiting_warnings.brand_id in (select private.brand_ids_with_role('{distribution}'))
      and waiting_warnings.brand_id not in (select private.owned_brand_ids())
    union all
    select 'low_supplies'::public.waiting_kind, private.count_low_supplies(waiting_warnings.brand_id)
    where waiting_warnings.brand_id in (select private.managed_brand_ids())
      and waiting_warnings.brand_id not in (select private.owned_brand_ids())
    union all
    select 'late_sewing'::public.waiting_kind, (
      select count(*)::integer from private.sewing_card_details as cards
      where cards.brand_id = waiting_warnings.brand_id
        and private.is_late_card(cards.brand_id, cards.status, cards.taken_on)
    )
    where waiting_warnings.brand_id in (select private.brand_ids_with_role('{sewing}'))
  ) as warnings
  where warnings.amount > 0
$$;

select private.patch_function('public.my_waiting_work(uuid)', array[
  [
    '  from private.count_unfilled_cuts(my_waiting_work.brand_id) as cuts (amount)
  where cuts.amount > 0',
    '  from private.count_unfilled_cuts(my_waiting_work.brand_id) as cuts (amount)
  where cuts.amount > 0
  union all
  select warnings.kind, warnings.amount from private.waiting_warnings(my_waiting_work.brand_id) as warnings
  where warnings.kind in (''low_goods'', ''low_supplies'', ''late_sewing'')'
  ]
]);

select private.patch_function(
  'public.list_sewing_cards',
  array[
    [
      'else sorted.status = any (only_statuses)',
      'else sorted.status = any (only_statuses)
        or (''late'' = any (only_statuses) and private.is_late_card(sorted.brand_id, sorted.status, sorted.taken_on))'
    ]
  ]
);

select private.patch_function(
  'public.list_products',
  array[
    [', quantity integer, places jsonb', ', is_low boolean, quantity integer, places jsonb'],
    [
      '  ), shown as (
    select
      models.*,',
      '  ), low as materialized (
    select private.low_models(list_products.brand_id) as product_model_id where sees_stock
  ), shown as (
    select
      models.*,
      models.id in (select low.product_model_id from low) as is_low,'
    ],
    [
      'then shown.level = any (only_levels)',
      'then shown.level = any (only_levels) or (''low'' = any (only_levels) and shown.is_low)'
    ],
    [
      '    sorted.level,
',
      '    sorted.level,
    sorted.is_low,
'
    ]
  ],
  true
);

select private.patch_function('public.get_key_numbers(uuid)', array[
  ['low_supplies integer,', 'low_supplies integer, low_goods integer,'],
  [
    '      select count(*)::integer
      from public.supplies
      cross join lateral (
        select coalesce(sum(lots.remaining), 0) as remaining from private.supply_stock as lots where lots.supply_id = supplies.id
      ) as stock
      where supplies.brand_id = get_key_numbers.brand_id
        and supplies.archived_at is null
        and private.supply_level(stock.remaining, supplies.minimum_quantity) <> ''enough''
    ),',
    '      select private.count_low_supplies(get_key_numbers.brand_id)
    ),
    (
      select count(*)::integer from private.low_models(get_key_numbers.brand_id)
    ),'
  ]
], true);

select private.patch_function(
  'public.save_brand_settings',
  array[
    ['editing_key uuid DEFAULT NULL::uuid)', 'editing_key uuid DEFAULT NULL::uuid, sewing_day_limit integer DEFAULT NULL::integer)'],
    [
      'session_timeout_minutes = save_brand_settings.session_timeout_minutes',
      'session_timeout_minutes = save_brand_settings.session_timeout_minutes,
    sewing_day_limit = save_brand_settings.sewing_day_limit'
    ]
  ],
  true
);

create function public.get_product_minimums(product_model_id uuid) returns table (
  size_id uuid, size_name text, minimum_quantity integer, quantity integer, is_low boolean
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  model public.product_models;
begin
  select * into model from public.product_models where product_models.id = get_product_minimums.product_model_id;
  if model.id is null then
    return;
  end if;
  perform private.require_brand(model.brand_id, '{distribution,cashier,finishing,finance}');

  return query
  select sizes.id, sizes.name, minimums.minimum_quantity, coalesce(stock.quantity, 0), coalesce(minimums.is_low, false)
  from public.sizes
  left join private.model_minimums(model.brand_id) as minimums
    on minimums.product_model_id = model.id and minimums.size_id = sizes.id
  left join lateral (
    select sum(held.quantity)::integer as quantity from private.held_stock as held
    where held.product_model_id = model.id and held.size_id = sizes.id
  ) as stock on true
  where sizes.id in (
    select items.size_id from public.product_items as items where items.product_model_id = model.id
  )
  order by sizes.sort_order, sizes.name;
end
$$;

create function public.save_product_minimums(
  product_model_id uuid, minimums jsonb, draft_id uuid default null, editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  model public.product_models;
begin
  select * into model from public.product_models
  where product_models.id = save_product_minimums.product_model_id
  for no key update;
  perform private.require_brand(model.brand_id, '{}');
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;

  delete from public.product_minimums as kept
  using jsonb_to_recordset(save_product_minimums.minimums) as entered (size_id uuid, minimum_quantity integer)
  where kept.product_model_id = model.id
    and kept.size_id = entered.size_id
    and entered.minimum_quantity is null;

  insert into public.product_minimums as kept (brand_id, product_model_id, size_id, minimum_quantity)
  select model.brand_id, model.id, entered.size_id, entered.minimum_quantity
  from jsonb_to_recordset(save_product_minimums.minimums) as entered (size_id uuid, minimum_quantity integer)
  where entered.minimum_quantity is not null
  on conflict (product_model_id, size_id) do update set minimum_quantity = excluded.minimum_quantity
  where kept.minimum_quantity <> excluded.minimum_quantity;

  perform private.finish_draft(save_product_minimums.draft_id, save_product_minimums.editing_key);
end
$$;

drop function private.patch_function;
revoke execute on all functions in schema private from public, anon;
grant execute on function private.waiting_warnings to authenticated;
revoke execute on function
  public.list_products, public.get_key_numbers, public.save_brand_settings,
  public.get_product_minimums, public.save_product_minimums
from public, anon;
grant execute on function
  public.list_products, public.get_key_numbers, public.save_brand_settings,
  public.get_product_minimums, public.save_product_minimums
to authenticated;
