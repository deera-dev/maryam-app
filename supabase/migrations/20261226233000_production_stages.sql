create type public.production_stage as enum (
  'uncarded', 'at_sewer', 'to_inspect', 'in_repair', 'at_finishing', 'on_its_way', 'in_warehouse', 'in_transit', 'in_store'
);

create or replace function private.pieces_in_stages(brand_id uuid)
returns table (product_model_id uuid, stage text, quantity integer)
language sql stable set search_path = ''
as $$
  select results.product_model_id, 'uncarded', results.remaining
  from private.uncarded_results as results
  join public.product_models as models on models.id = results.product_model_id
  where results.brand_id = pieces_in_stages.brand_id
    and models.voided_at is null
    and models.archived_at is null
    and not coalesce((
      select bool_and(cards.is_past) from public.sewing_cards as cards
      where cards.product_model_id = models.id and cards.voided_at is null
    ), false)
  union all
  select
    cards.product_model_id,
    case
      when cards.handed_in_on is null then 'at_sewer'
      when private.is_inspected(cards.id) then 'in_repair'
      else 'to_inspect'
    end,
    items.remaining
  from public.sewing_cards as cards
  join private.inspected_items as items on items.sewing_card_id = cards.id
  where cards.brand_id = pieces_in_stages.brand_id and cards.voided_at is null and not cards.is_past
  union all
  select models.product_model_id, stages.stage, stages.quantity
  from private.finishing_models as models
  cross join lateral (values
    ('in_repair', models.in_repair), ('at_finishing', models.remaining), ('on_its_way', models.on_its_way)
  ) as stages (stage, quantity)
  where models.brand_id = pieces_in_stages.brand_id
$$;

create function private.production_pieces(brand_id uuid)
returns table (product_model_id uuid, stage public.production_stage, quantity integer)
language sql stable set search_path = ''
as $$
  select parts.product_model_id, parts.stage::public.production_stage, parts.quantity
  from private.pieces_in_stages(production_pieces.brand_id) as parts
  where parts.quantity > 0
  union all
  select
    stock.product_model_id,
    (case locations.kind when 'store' then 'in_store' else 'in_warehouse' end)::public.production_stage,
    stock.quantity
  from private.held_stock as stock
  join public.locations on locations.id = stock.location_id
  where stock.brand_id = production_pieces.brand_id and stock.quantity > 0
  union all
  select items.product_model_id, 'in_transit', lines.sent_quantity
  from public.delivery_notes as notes
  join public.delivery_note_items as lines on lines.delivery_note_id = notes.id
  join public.product_items as items on items.id = lines.product_item_id
  where notes.brand_id = production_pieces.brand_id and notes.received_at is null and notes.voided_at is null
$$;

create function public.count_production_stages(brand_id uuid)
returns table (stage public.production_stage, pieces integer, models integer)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(
    count_production_stages.brand_id, '{fabric_warehouse,cutting,sewing,finishing,distribution,finance}'
  );

  return query
  select stages.stage, coalesce(sum(parts.quantity), 0)::integer, count(distinct parts.product_model_id)::integer
  from unnest(enum_range(null::public.production_stage)) as stages (stage)
  left join private.production_pieces(count_production_stages.brand_id) as parts on parts.stage = stages.stage
  group by stages.stage
  order by stages.stage;
end
$$;

create function public.list_production_models(
  brand_id uuid,
  search text default '',
  only_stages public.production_stage[] default '{}',
  sort public.quantity_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  period_label text,
  main_fabric_name text,
  cut_on date,
  uncarded integer,
  at_sewer integer,
  to_inspect integer,
  in_repair integer,
  at_finishing integer,
  on_its_way integer,
  in_warehouse integer,
  in_transit integer,
  in_store integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  wanted text := trim(coalesce(list_production_models.search, ''));
  pattern text := private.search_pattern(list_production_models.search);
begin
  perform private.require_brand(
    list_production_models.brand_id, '{fabric_warehouse,cutting,sewing,finishing,distribution,finance}'
  );

  return query
  with placed as (
    select
      parts.product_model_id,
      sum(parts.quantity) filter (where cardinality(only_stages) = 0 or parts.stage = any (only_stages)) as counted,
      coalesce(sum(parts.quantity) filter (where parts.stage = 'uncarded'), 0)::integer as uncarded,
      coalesce(sum(parts.quantity) filter (where parts.stage = 'at_sewer'), 0)::integer as at_sewer,
      coalesce(sum(parts.quantity) filter (where parts.stage = 'to_inspect'), 0)::integer as to_inspect,
      coalesce(sum(parts.quantity) filter (where parts.stage = 'in_repair'), 0)::integer as in_repair,
      coalesce(sum(parts.quantity) filter (where parts.stage = 'at_finishing'), 0)::integer as at_finishing,
      coalesce(sum(parts.quantity) filter (where parts.stage = 'on_its_way'), 0)::integer as on_its_way,
      coalesce(sum(parts.quantity) filter (where parts.stage = 'in_warehouse'), 0)::integer as in_warehouse,
      coalesce(sum(parts.quantity) filter (where parts.stage = 'in_transit'), 0)::integer as in_transit,
      coalesce(sum(parts.quantity) filter (where parts.stage = 'in_store'), 0)::integer as in_store
    from private.production_pieces(list_production_models.brand_id) as parts
    group by parts.product_model_id
  ), sorted as (
    select
      models.id as model_id,
      models.code,
      models.main_fabric_id,
      models.cut_on,
      models.archived_at,
      placed.*,
      case when sort = 'code' then lower(models.code) else '' end as text_key,
      case when sort = 'quantity' then -coalesce(placed.counted, 0) else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from models.cut_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from models.created_at) as time_key
    from public.product_models as models
    left join placed on placed.product_model_id = models.id
    where models.brand_id = list_production_models.brand_id and models.voided_at is null
  )
  select
    sorted.model_id,
    sorted.code,
    private.period_label(sorted.model_id),
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = sorted.main_fabric_id),
    sorted.cut_on,
    coalesce(sorted.uncarded, 0),
    coalesce(sorted.at_sewer, 0),
    coalesce(sorted.to_inspect, 0),
    coalesce(sorted.in_repair, 0),
    coalesce(sorted.at_finishing, 0),
    coalesce(sorted.on_its_way, 0),
    coalesce(sorted.in_warehouse, 0),
    coalesce(sorted.in_transit, 0),
    coalesce(sorted.in_store, 0)
  from sorted
  where (
      sorted.counted > 0
      or wanted <> '' and cardinality(only_stages) = 0 and sorted.archived_at is null
    )
    and (
      sorted.code ilike pattern
      or exists (
        select from private.product_item_names as items
        where items.product_model_id = sorted.model_id and items.plain_color_name ilike pattern
      )
    )
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.model_id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.day_key, last_seen.time_key, last_seen.model_id
        from sorted as last_seen where last_seen.model_id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.model_id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.get_production_journey(product_model_id uuid)
returns table (stage public.production_stage, pieces integer, moved_at timestamptz, moved_by text)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  model public.product_models;
begin
  select * into model from public.product_models as models
  where models.id = get_production_journey.product_model_id;
  if model.id is null then
    return;
  end if;
  perform private.require_brand(
    model.brand_id, '{fabric_warehouse,cutting,sewing,finishing,distribution,finance}'
  );

  return query
  with moves as (
    select 'uncarded'::public.production_stage as stage, model.created_at as moved_at, model.created_by as moved_by
    where exists (select from public.cutting_results as results where results.product_model_id = model.id)
    union all
    select 'at_sewer', cards.created_at, cards.created_by
    from public.sewing_cards as cards
    where cards.product_model_id = model.id and cards.voided_at is null
    union all
    select 'to_inspect', cards.handed_in_at, cards.handed_in_by
    from public.sewing_cards as cards
    where cards.product_model_id = model.id and cards.voided_at is null and cards.handed_in_at is not null
    union all
    select
      (case lines.outcome when 'passed' then 'at_finishing' else 'in_repair' end)::public.production_stage,
      inspections.created_at, inspections.created_by
    from public.sewing_cards as cards
    join public.inspections on inspections.sewing_card_id = cards.id and inspections.voided_at is null
    join public.inspection_items as lines
      on lines.inspection_id = inspections.id and lines.outcome in ('passed', 'repair')
    where cards.product_model_id = model.id and cards.voided_at is null
    union all
    select 'in_repair', defects.created_at, defects.created_by
    from public.product_items as items
    join public.finishing_defects as defects
      on defects.product_item_id = items.id and defects.outcome = 'repair' and defects.voided_at is null
    where items.product_model_id = model.id
    union all
    select 'on_its_way', batches.created_at, batches.created_by
    from public.product_items as items
    join public.finishing_batch_items as lines on lines.product_item_id = items.id
    join public.finishing_batches as batches on batches.id = lines.finishing_batch_id and batches.voided_at is null
    where items.product_model_id = model.id
    union all
    select
      (case locations.kind when 'store' then 'in_store' else 'in_warehouse' end)::public.production_stage,
      movements.created_at, movements.created_by
    from public.product_items as items
    join public.stock_movements as movements
      on movements.product_item_id = items.id and movements.quantity > 0 and movements.reversed_movement_id is null
    join public.locations on locations.id = movements.location_id
    where items.product_model_id = model.id
      and not exists (
        select from public.stock_movements as reversals where reversals.reversed_movement_id = movements.id
      )
    union all
    select 'in_transit', notes.created_at, notes.created_by
    from public.product_items as items
    join public.delivery_note_items as lines on lines.product_item_id = items.id
    join public.delivery_notes as notes on notes.id = lines.delivery_note_id and notes.voided_at is null
    where items.product_model_id = model.id
  ), last_moves as (
    select distinct on (moves.stage) moves.* from moves
    order by moves.stage, moves.moved_at desc
  )
  select stages.stage, coalesce(placed.pieces, 0), last_moves.moved_at, private.staff_name(last_moves.moved_by)
  from unnest(enum_range(null::public.production_stage)) as stages (stage)
  left join last_moves on last_moves.stage = stages.stage
  left join (
    select parts.stage, sum(parts.quantity)::integer as pieces
    from private.production_pieces(model.brand_id) as parts
    where parts.product_model_id = model.id
    group by parts.stage
  ) as placed on placed.stage = stages.stage
  order by stages.stage;
end
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  private.pieces_in_stages(uuid),
  private.production_pieces(uuid)
from authenticated;
grant execute on function
  public.count_production_stages(uuid),
  public.list_production_models(uuid, text, public.production_stage[], public.quantity_sort, uuid, integer),
  public.get_production_journey(uuid)
to authenticated;
