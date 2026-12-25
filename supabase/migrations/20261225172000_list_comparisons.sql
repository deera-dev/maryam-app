create function private.price_per_unit(total_price bigint, quantity numeric) returns bigint
language sql immutable set search_path = ''
as $$ select round(price_per_unit.total_price / nullif(price_per_unit.quantity, 0))::bigint $$;

create function private.last_fabric_price(fabric_id uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select case when private.sees_price(purchases.brand_id, purchases.created_by) then
    private.price_per_unit(lots.total_price, lots.quantity)
  end
  from public.fabric_lots as lots
  join public.purchases on purchases.id = lots.purchase_id
  where lots.fabric_id = last_fabric_price.fabric_id
    and purchases.voided_at is null
  order by purchases.purchased_on desc, purchases.created_at desc, lots.id
  limit 1
$$;

create function private.last_supply_price(supply_id uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select case when private.sees_price(purchases.brand_id, purchases.created_by) then
    private.price_per_unit(lots.total_price, lots.quantity)
  end
  from public.supply_lots as lots
  join public.purchases on purchases.id = lots.purchase_id
  where lots.supply_id = last_supply_price.supply_id
    and purchases.voided_at is null
  order by purchases.purchased_on desc, purchases.created_at desc, lots.id
  limit 1
$$;

drop function public.list_fabrics(
  uuid, text, uuid[], uuid[], uuid[], public.fabric_unit[], public.stock_level[],
  public.master_status[], public.fabric_sort, uuid, integer
);
drop function public.list_fabric_lots(
  uuid, text, uuid[], public.purchase_payment[], public.stock_level[], public.purchase_status[], date,
  date, uuid, public.purchase_sort, uuid, integer
);
drop function public.list_supplies(
  uuid, text, uuid[], public.supply_level[], public.master_status[], public.supply_sort, uuid, integer
);
drop function public.list_supply_purchases(
  uuid, text, uuid[], public.purchase_payment[], public.purchase_status[], date, date, uuid,
  public.purchase_sort, uuid, integer
);
drop function public.list_supply_usages(uuid, uuid, uuid, uuid, integer);

create function public.list_fabrics(
  brand_id uuid,
  search text default '',
  only_type_ids uuid[] default '{}',
  only_supplier_ids uuid[] default '{}',
  only_color_ids uuid[] default '{}',
  only_units public.fabric_unit[] default '{}',
  only_stock public.stock_level[] default '{}',
  only_statuses public.master_status[] default '{}',
  sort public.fabric_sort default 'code',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  vendor_code text,
  name text,
  short_code text,
  unit public.fabric_unit,
  type_name text,
  supplier_name text,
  colors jsonb,
  remaining numeric,
  last_price bigint,
  unused_capital bigint,
  last_purchased_on date,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with counted as (
    select
      fabrics.*,
      coalesce(stock.remaining, 0) as remaining,
      stock.last_purchased_on
    from public.fabrics
    left join lateral (
      select
        sum(lots.remaining) as remaining,
        max(lots.purchased_on) filter (where lots.voided_at is null) as last_purchased_on
      from private.fabric_stock as lots
      where lots.fabric_id = fabrics.id
    ) as stock on true
    where fabrics.brand_id = list_fabrics.brand_id
  ), sorted as (
    select
      counted.*,
      case sort
        when 'stock' then -counted.remaining
        when 'last_purchase' then -extract(epoch from coalesce(counted.last_purchased_on, '-infinity'::date))
        else 0
      end as number_key,
      lower(case when sort = 'name' then counted.name else coalesce(counted.vendor_code, counted.name) end) as text_key
    from counted
  ), page as (
    select sorted.*
    from sorted
    where (
        sorted.name ilike private.search_pattern(list_fabrics.search)
        or sorted.short_code ilike private.search_pattern(list_fabrics.search)
        or sorted.vendor_code ilike private.search_pattern(list_fabrics.search)
        or exists (
          select from public.fabric_colorways as colorways
          where colorways.fabric_id = sorted.id
            and sorted.vendor_code || ' / ' || colorways.code ilike private.search_pattern(list_fabrics.search)
        )
      )
      and (cardinality(only_type_ids) = 0 or sorted.fabric_type_id = any (only_type_ids))
      and (cardinality(only_supplier_ids) = 0 or sorted.supplier_id = any (only_supplier_ids))
      and (cardinality(only_units) = 0 or sorted.unit = any (only_units))
      and (
        cardinality(only_color_ids) = 0
        or exists (
          select from public.fabric_colorways as colorways
          where colorways.fabric_id = sorted.id
            and colorways.archived_at is null
            and colorways.color_id = any (only_color_ids)
        )
      )
      and (
        cardinality(only_stock) = 0
        or (case when sorted.remaining > 0 then 'in_stock' else 'used_up' end)::public.stock_level = any (only_stock)
      )
      and private.has_status(sorted.archived_at, only_statuses)
      and (
        after_id is null
        or (sorted.number_key, sorted.text_key, sorted.id) > (
          select last_seen.number_key, last_seen.text_key, last_seen.id
          from sorted as last_seen where last_seen.id = after_id
        )
      )
    order by sorted.number_key, sorted.text_key, sorted.id
    limit least(greatest(page_size, 1), 100)
  )
  select
    page.id,
    page.vendor_code,
    page.name,
    page.short_code,
    page.unit,
    (select fabric_types.name from public.fabric_types where fabric_types.id = page.fabric_type_id),
    (select suppliers.name from public.suppliers where suppliers.id = page.supplier_id),
    (
      select coalesce(jsonb_agg(jsonb_build_object(
        'name', concat_ws(' ', stock.code, stock.color_name),
        'remaining', stock.remaining
      ) order by stock.remaining desc, stock.code, stock.color_name), '[]')
      from public.get_fabric_stock(page.id) as stock
      where stock.archived_at is null or stock.remaining > 0
    ),
    page.remaining,
    private.last_fabric_price(page.id),
    (select capital.unused from public.get_fabric_capital(page.brand_id, page.id) as capital),
    page.last_purchased_on,
    page.archived_at
  from page
  order by page.number_key, page.text_key, page.id
$$;

create function public.list_fabric_lots(
  brand_id uuid,
  search text default '',
  only_supplier_ids uuid[] default '{}',
  only_payments public.purchase_payment[] default '{}',
  only_stock public.stock_level[] default '{}',
  only_statuses public.purchase_status[] default '{}',
  purchased_from date default null,
  purchased_until date default null,
  only_fabric_id uuid default null,
  sort public.purchase_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  purchase_id uuid,
  code text,
  fabric_name text,
  colorway_name text,
  unit public.fabric_unit,
  quantity numeric,
  remaining numeric,
  supplier_name text,
  purchased_on date,
  payment public.purchase_payment,
  price_per_unit bigint,
  total_price bigint,
  voided_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_fabric_lots.search);
begin
  perform private.require_brand(list_fabric_lots.brand_id, '{fabric_warehouse,cutting,finance}');

  return query
  with shown as (
    select
      lots.id,
      lots.purchase_id,
      lots.code,
      concat_ws(' ', fabrics.vendor_code, fabrics.name) as fabric_name,
      concat_ws(' ', colorways.code, colors.name) as colorway_name,
      fabrics.vendor_code || ' / ' || colorways.code as full_code,
      fabrics.short_code,
      fabrics.unit,
      lots.quantity,
      stock.remaining,
      purchases.supplier_id,
      suppliers.name as supplier_name,
      purchases.purchased_on,
      purchases.created_at,
      purchases.payment,
      case when private.sees_price(lots.brand_id, purchases.created_by) then
        private.price_per_unit(lots.total_price, lots.quantity)
      end as price_per_unit,
      case when private.sees_price(lots.brand_id, purchases.created_by) then lots.total_price end as total_price,
      purchases.voided_at
    from public.fabric_lots as lots
    join private.fabric_stock as stock on stock.lot_id = lots.id
    join public.purchases on purchases.id = lots.purchase_id
    join public.suppliers on suppliers.id = purchases.supplier_id
    join public.fabrics on fabrics.id = lots.fabric_id
    join public.fabric_colorways as colorways on colorways.id = lots.fabric_colorway_id
    join public.colors on colors.id = colorways.color_id
    where lots.brand_id = list_fabric_lots.brand_id
      and (only_fabric_id is null or lots.fabric_id = only_fabric_id)
  ), sorted as (
    select
      shown.*,
      case sort
        when 'quantity' then -shown.quantity
        when 'price' then -coalesce(shown.total_price, 0)
        when 'oldest' then extract(epoch from shown.purchased_on)
        else -extract(epoch from shown.purchased_on)
      end as first_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from shown.created_at) as second_key
    from shown
  )
  select
    sorted.id,
    sorted.purchase_id,
    sorted.code,
    sorted.fabric_name,
    sorted.colorway_name,
    sorted.unit,
    sorted.quantity,
    sorted.remaining,
    sorted.supplier_name,
    sorted.purchased_on,
    sorted.payment,
    sorted.price_per_unit,
    sorted.total_price,
    sorted.voided_at
  from sorted
  where (
      sorted.code ilike pattern
      or sorted.fabric_name ilike pattern
      or sorted.colorway_name ilike pattern
      or sorted.full_code ilike pattern
      or sorted.short_code ilike pattern
      or sorted.supplier_name ilike pattern
    )
    and (cardinality(only_supplier_ids) = 0 or sorted.supplier_id = any (only_supplier_ids))
    and (cardinality(only_payments) = 0 or sorted.payment = any (only_payments))
    and (
      cardinality(only_stock) = 0
      or (case when sorted.remaining > 0 then 'in_stock' else 'used_up' end)::public.stock_level = any (only_stock)
    )
    and case
      when cardinality(only_statuses) = 0 then sorted.voided_at is null
      else (case when sorted.voided_at is null then 'kept' else 'voided' end)::public.purchase_status = any (only_statuses)
    end
    and (purchased_from is null or sorted.purchased_on >= purchased_from)
    and (purchased_until is null or sorted.purchased_on <= purchased_until)
    and (
      after_id is null
      or (sorted.first_key, sorted.second_key, sorted.code) > (
        select last_seen.first_key, last_seen.second_key, last_seen.code
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.first_key, sorted.second_key, sorted.code
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_supplies(
  brand_id uuid,
  search text default '',
  only_type_ids uuid[] default '{}',
  only_levels public.supply_level[] default '{}',
  only_statuses public.master_status[] default '{}',
  sort public.supply_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  name text,
  unit public.supply_unit,
  type_name text,
  remaining numeric,
  minimum_quantity numeric,
  last_price bigint,
  last_purchased_on date,
  level public.supply_level,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with counted as (
    select
      supplies.*,
      coalesce((
        select sum(lots.remaining) from private.supply_stock as lots where lots.supply_id = supplies.id
      ), 0) as remaining
    from public.supplies
    where supplies.brand_id = list_supplies.brand_id
  ), sorted as (
    select
      counted.*,
      private.supply_level(counted.remaining, counted.minimum_quantity) as level,
      case sort
        when 'least_stock' then counted.remaining
        when 'newest' then -extract(epoch from counted.created_at)
        else 0
      end as number_key,
      lower(counted.name) as text_key
    from counted
  ), page as (
    select sorted.*
    from sorted
    where (
        sorted.name ilike private.search_pattern(list_supplies.search)
        or sorted.code ilike private.search_pattern(list_supplies.search)
      )
      and (cardinality(only_type_ids) = 0 or sorted.supply_type_id = any (only_type_ids))
      and (cardinality(only_levels) = 0 or sorted.level = any (only_levels))
      and private.has_status(sorted.archived_at, only_statuses)
      and (
        after_id is null
        or (sorted.number_key, sorted.text_key, sorted.id) > (
          select last_seen.number_key, last_seen.text_key, last_seen.id
          from sorted as last_seen where last_seen.id = after_id
        )
      )
    order by sorted.number_key, sorted.text_key, sorted.id
    limit least(greatest(page_size, 1), 100)
  )
  select
    page.id,
    page.code,
    page.name,
    page.unit,
    (select supply_types.name from public.supply_types where supply_types.id = page.supply_type_id),
    page.remaining,
    page.minimum_quantity,
    private.last_supply_price(page.id),
    (
      select max(lots.purchased_on) from private.supply_stock as lots
      where lots.supply_id = page.id and lots.voided_at is null
    ),
    page.level,
    page.archived_at
  from page
  order by page.number_key, page.text_key, page.id
$$;

create function public.list_supply_purchases(
  brand_id uuid,
  search text default '',
  only_supplier_ids uuid[] default '{}',
  only_payments public.purchase_payment[] default '{}',
  only_statuses public.purchase_status[] default '{}',
  purchased_from date default null,
  purchased_until date default null,
  only_supply_id uuid default null,
  sort public.purchase_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  purchase_id uuid,
  document_number text,
  supply_name text,
  unit public.supply_unit,
  quantity numeric,
  supplier_name text,
  purchased_on date,
  payment public.purchase_payment,
  price_per_unit bigint,
  total_price bigint,
  voided_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_supply_purchases.search);
begin
  perform private.require_brand(list_supply_purchases.brand_id, '{finance}');

  return query
  with shown as (
    select
      lots.id,
      lots.purchase_id,
      purchases.document_number,
      supplies.name as supply_name,
      supplies.code as supply_code,
      supplies.unit,
      lots.quantity,
      purchases.supplier_id,
      suppliers.name as supplier_name,
      purchases.purchased_on,
      purchases.created_at,
      purchases.payment,
      case when private.sees_price(lots.brand_id, purchases.created_by) then
        private.price_per_unit(lots.total_price, lots.quantity)
      end as price_per_unit,
      case when private.sees_price(lots.brand_id, purchases.created_by) then lots.total_price end as total_price,
      purchases.voided_at
    from public.supply_lots as lots
    join public.purchases on purchases.id = lots.purchase_id
    join public.suppliers on suppliers.id = purchases.supplier_id
    join public.supplies on supplies.id = lots.supply_id
    where lots.brand_id = list_supply_purchases.brand_id
      and (only_supply_id is null or lots.supply_id = only_supply_id)
  ), sorted as (
    select
      shown.*,
      case sort
        when 'quantity' then -shown.quantity
        when 'price' then -coalesce(shown.total_price, 0)
        when 'oldest' then extract(epoch from shown.purchased_on)
        else -extract(epoch from shown.purchased_on)
      end as first_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from shown.created_at) as second_key
    from shown
  )
  select
    sorted.id,
    sorted.purchase_id,
    sorted.document_number,
    sorted.supply_name,
    sorted.unit,
    sorted.quantity,
    sorted.supplier_name,
    sorted.purchased_on,
    sorted.payment,
    sorted.price_per_unit,
    sorted.total_price,
    sorted.voided_at
  from sorted
  where (
      sorted.document_number ilike pattern
      or sorted.supply_name ilike pattern
      or sorted.supply_code ilike pattern
      or sorted.supplier_name ilike pattern
    )
    and (cardinality(only_supplier_ids) = 0 or sorted.supplier_id = any (only_supplier_ids))
    and (cardinality(only_payments) = 0 or sorted.payment = any (only_payments))
    and case
      when cardinality(only_statuses) = 0 then sorted.voided_at is null
      else (case when sorted.voided_at is null then 'kept' else 'voided' end)::public.purchase_status = any (only_statuses)
    end
    and (purchased_from is null or sorted.purchased_on >= purchased_from)
    and (purchased_until is null or sorted.purchased_on <= purchased_until)
    and (
      after_id is null
      or (sorted.first_key, sorted.second_key, sorted.id) > (
        select last_seen.first_key, last_seen.second_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.first_key, sorted.second_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.supply_usage_cost(supply_usage_id uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select sum(round(taken.quantity * lots.total_price / lots.quantity))::bigint
  from public.supply_usage_lots as taken
  join public.supply_lots as lots on lots.id = taken.supply_lot_id
  where taken.supply_usage_id = supply_usage_cost.supply_usage_id
$$;

create function public.list_supply_usages(
  brand_id uuid,
  only_product_model_id uuid default null,
  only_supply_id uuid default null,
  search text default '',
  used_from date default null,
  used_until date default null,
  sort public.purchase_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  product_model_id uuid,
  model_code text,
  supply_id uuid,
  supply_name text,
  unit public.supply_unit,
  quantity numeric,
  total_cost bigint,
  used_on date,
  note text,
  created_by_name text,
  can_void boolean,
  own_void_until timestamptz,
  sources jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_supply_usages.search);
  shows_cost boolean := private.holds_permission(list_supply_usages.brand_id, 'view_cost');
  voids_all boolean := private.holds_permission(list_supply_usages.brand_id, 'void_transaction');
begin
  perform private.require_brand(list_supply_usages.brand_id, '{finance}');

  return query
  with shown as (
    select
      usages.*,
      models.code as model_code,
      models.voided_at is null as is_kept,
      supplies.name as supply_name,
      supplies.code as supply_code,
      supplies.unit,
      case when shows_cost then private.supply_usage_cost(usages.id) end as total_cost
    from public.supply_usages as usages
    join public.product_models as models on models.id = usages.product_model_id
    join public.supplies on supplies.id = usages.supply_id
    where usages.brand_id = list_supply_usages.brand_id
      and usages.voided_at is null
      and (only_product_model_id is null or usages.product_model_id = only_product_model_id)
      and (only_supply_id is null or usages.supply_id = only_supply_id)
      and (models.voided_at is null or only_product_model_id is not null)
  ), sorted as (
    select
      shown.*,
      case sort
        when 'quantity' then -shown.quantity
        when 'price' then -coalesce(shown.total_cost, 0)
        when 'oldest' then extract(epoch from shown.used_on)
        else -extract(epoch from shown.used_on)
      end as first_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from shown.created_at) as second_key
    from shown
  )
  select
    sorted.id,
    sorted.product_model_id,
    sorted.model_code,
    sorted.supply_id,
    sorted.supply_name,
    sorted.unit,
    sorted.quantity,
    sorted.total_cost,
    sorted.used_on,
    sorted.note,
    private.staff_name(sorted.created_by),
    sorted.is_kept and (voids_all or private.own_void_until(sorted.created_by, sorted.created_at) is not null),
    case when sorted.is_kept then private.own_void_until(sorted.created_by, sorted.created_at) end,
    private.supply_usage_sources(sorted.id, shows_cost)
  from sorted
  where (
      sorted.model_code ilike pattern
      or sorted.supply_name ilike pattern
      or sorted.supply_code ilike pattern
    )
    and (used_from is null or sorted.used_on >= used_from)
    and (used_until is null or sorted.used_on <= used_until)
    and (
      after_id is null
      or (sorted.first_key, sorted.second_key, sorted.id) > (
        select last_seen.first_key, last_seen.second_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.first_key, sorted.second_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  private.last_fabric_price(uuid),
  private.last_supply_price(uuid),
  public.list_fabrics(
    uuid, text, uuid[], uuid[], uuid[], public.fabric_unit[], public.stock_level[],
    public.master_status[], public.fabric_sort, uuid, integer
  ),
  public.list_fabric_lots(
    uuid, text, uuid[], public.purchase_payment[], public.stock_level[], public.purchase_status[], date,
    date, uuid, public.purchase_sort, uuid, integer
  ),
  public.list_supplies(
    uuid, text, uuid[], public.supply_level[], public.master_status[], public.supply_sort, uuid, integer
  ),
  public.list_supply_purchases(
    uuid, text, uuid[], public.purchase_payment[], public.purchase_status[], date, date, uuid,
    public.purchase_sort, uuid, integer
  ),
  public.list_supply_usages(
    uuid, uuid, uuid, text, date, date, public.purchase_sort, uuid, integer
  )
to authenticated;
