create type public.product_level as enum ('in_stock', 'used_up', 'not_stocked');
create type public.product_gap as enum ('photo', 'price');
create type public.product_sort as enum ('newest', 'oldest', 'code', 'quantity');

create view private.held_stock as
  select
    items.brand_id,
    items.product_model_id,
    items.size_id,
    movements.product_item_id,
    movements.location_id,
    sum(movements.quantity)::integer as quantity
  from public.stock_movements as movements
  join public.product_items as items on items.id = movements.product_item_id
  where movements.reversed_movement_id is null
    and not exists (
      select from public.stock_movements as reversals where reversals.reversed_movement_id = movements.id
    )
  group by items.brand_id, items.product_model_id, items.size_id, movements.product_item_id, movements.location_id;

create function private.product_prices(product_model_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  with chosen as (
    select items.size_id from public.product_items as items
    where items.product_model_id = product_prices.product_model_id
    union
    select prices.size_id from public.product_prices as prices
    where prices.product_model_id = product_prices.product_model_id and prices.price is not null
  )
  select coalesce(jsonb_agg(
    jsonb_build_object('id', sizes.id, 'name', sizes.name, 'price', prices.price)
    order by sizes.sort_order, sizes.name
  ), '[]')
  from public.product_models as models
  join public.sizes on sizes.brand_id = models.brand_id
  left join public.product_prices as prices
    on prices.product_model_id = models.id and prices.size_id = sizes.id
  where models.id = product_prices.product_model_id
    and case
      when exists (select from chosen) then sizes.id in (select chosen.size_id from chosen)
      else sizes.archived_at is null
    end
$$;

create function public.list_products(
  brand_id uuid,
  search text default '',
  only_levels public.product_level[] default '{}',
  only_location_ids uuid[] default '{}',
  only_size_ids uuid[] default '{}',
  only_color_ids uuid[] default '{}',
  only_gaps public.product_gap[] default '{}',
  only_cutter_ids uuid[] default '{}',
  only_fabric_ids uuid[] default '{}',
  only_statuses public.product_model_status[] default '{}',
  cut_from date default null,
  cut_until date default null,
  sort public.product_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  period_label text,
  main_fabric_name text,
  cut_on date,
  photo_path text,
  status public.product_model_status,
  pieces integer,
  sizes jsonb,
  level public.product_level,
  quantity integer,
  places jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_products.search);
  sees_stock boolean := list_products.brand_id in (
    select private.brand_ids_with_role('{distribution,cashier,finishing,finance}')
  );
begin
  perform private.require_brand(
    list_products.brand_id, '{cutting,fabric_warehouse,distribution,cashier,finishing,finance}'
  );

  return query
  with wanted as (
    select items.id, items.product_model_id
    from private.product_item_names as items
    where items.brand_id = list_products.brand_id
      and (cardinality(only_size_ids) = 0 or items.size_id = any (only_size_ids))
      and (cardinality(only_color_ids) = 0 or items.color_id = any (only_color_ids))
  ), held as (
    select wanted.product_model_id, stock.location_id, sum(stock.quantity)::integer as quantity
    from private.held_stock as stock
    join wanted on wanted.id = stock.product_item_id
    where sees_stock
      and stock.brand_id = list_products.brand_id
      and (cardinality(only_location_ids) = 0 or stock.location_id = any (only_location_ids))
    group by wanted.product_model_id, stock.location_id
  ), totals as (
    select held.product_model_id, sum(held.quantity)::integer as quantity from held group by held.product_model_id
  ), shown as (
    select
      models.*,
      totals.quantity,
      (case
        when not sees_stock then null
        when totals.quantity is null then 'not_stocked'
        when totals.quantity > 0 then 'in_stock'
        else 'used_up'
      end)::public.product_level as level,
      (case
        when models.voided_at is not null then 'voided'
        when models.archived_at is not null then 'archived'
        else 'in_use'
      end)::public.product_model_status as status
    from public.product_models as models
    left join totals on totals.product_model_id = models.id
    where models.brand_id = list_products.brand_id
      and (
        cardinality(only_size_ids) = 0 and cardinality(only_color_ids) = 0
        or exists (select from wanted where wanted.product_model_id = models.id)
      )
      and (cardinality(only_cutter_ids) = 0 or models.cutter_id = any (only_cutter_ids))
      and (cardinality(only_fabric_ids) = 0 or models.main_fabric_id = any (only_fabric_ids))
      and (cut_from is null or models.cut_on >= cut_from)
      and (cut_until is null or models.cut_on <= cut_until)
      and (
        models.code ilike pattern
        or exists (
          select from private.product_item_names as items
          where items.product_model_id = models.id and items.plain_color_name ilike pattern
        )
      )
  ), sorted as (
    select
      shown.*,
      case sort
        when 'quantity' then -coalesce(shown.quantity, 0)
        when 'newest' then -extract(epoch from shown.cut_on)
        when 'oldest' then extract(epoch from shown.cut_on)
        else 0
      end as number_key,
      case when sort in ('code', 'quantity') then shown.code else '' end as text_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from shown.created_at) as time_key,
      case when sort = 'oldest' then 1 else -1 end * shown.sequence_number as place_key
    from shown
    where case
        when cardinality(only_statuses) = 0 then shown.status = 'in_use'
        else shown.status = any (only_statuses)
      end
      and case
        when not sees_stock then true
        when cardinality(only_levels) > 0 then shown.level = any (only_levels)
        else cardinality(only_location_ids) = 0 or shown.level = 'in_stock'
      end
      and (not 'photo' = any (only_gaps) or shown.photo_path is null)
      and (not 'price' = any (only_gaps) or exists (
        select from jsonb_array_elements(private.product_prices(shown.id)) as priced (size)
        where priced.size ->> 'price' is null
      ))
  )
  select
    sorted.id,
    sorted.code,
    private.period_label(sorted.id),
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = sorted.main_fabric_id),
    sorted.cut_on,
    sorted.photo_path,
    sorted.status,
    (
      select coalesce(sum(results.quantity), 0)::integer from public.cutting_results as results
      where results.product_model_id = sorted.id
    ),
    private.product_prices(sorted.id),
    sorted.level,
    sorted.quantity,
    (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', locations.id, 'name', locations.name, 'quantity', held.quantity)
        order by locations.kind, locations.name
      ), '[]')
      from held
      join public.locations on locations.id = held.location_id
      where held.product_model_id = sorted.id
    )
  from sorted
  where after_id is null
    or (sorted.number_key, sorted.text_key, sorted.time_key, sorted.place_key, sorted.id) > (
      select last_seen.number_key, last_seen.text_key, last_seen.time_key, last_seen.place_key, last_seen.id
      from sorted as last_seen where last_seen.id = after_id
    )
  order by sorted.number_key, sorted.text_key, sorted.time_key, sorted.place_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.get_product(product_model_id uuid) returns table (
  id uuid,
  code text,
  period_name text,
  main_fabric_name text,
  cut_on date,
  photo_path text,
  archived_at timestamptz,
  voided_at timestamptz,
  prices jsonb,
  can_edit_photo boolean,
  can_edit_prices boolean
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  model public.product_models;
begin
  select * into model from public.product_models where product_models.id = get_product.product_model_id;
  if model.id is null then
    return;
  end if;
  perform private.require_brand(
    model.brand_id, '{cutting,fabric_warehouse,distribution,cashier,finishing,finance}'
  );

  return query select
    model.id,
    model.code,
    (select periods.name from public.fiscal_periods as periods where periods.id = model.fiscal_period_id),
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = model.main_fabric_id),
    model.cut_on,
    model.photo_path,
    model.archived_at,
    model.voided_at,
    private.product_prices(model.id),
    model.voided_at is null and model.brand_id in (select private.brand_ids_with_role('{distribution}')),
    model.voided_at is null and private.holds_permission(model.brand_id, 'edit_price');
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.list_products(
    uuid, text, public.product_level[], uuid[], uuid[], uuid[], public.product_gap[], uuid[], uuid[],
    public.product_model_status[], date, date, public.product_sort, uuid, integer
  ),
  public.get_product(uuid)
to authenticated;
