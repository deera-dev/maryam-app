alter table public.product_model_cost_items
  add column unit public.quantity_unit,
  add constraint product_model_cost_items_unit_check check (unit is null or part = 'fabric');

update public.product_model_cost_items as items
set
  part = case when items.part = 'lining' then 'fabric' when renamed.is_other then 'other' else 'supply' end::public.cost_part,
  name = renamed.name
from (
  select
    moved.id,
    coalesce(kept.without_supplies, false) as is_other,
    case when moved.part = 'lining' then 'Puring' else 'Bordir' end
      || case when taken.is_taken then ' kode ini' else '' end as name
  from public.product_model_cost_items as moved
  join public.product_models as models on models.id = moved.product_model_id
  left join public.product_model_costs as kept on kept.product_model_id = moved.product_model_id
  cross join lateral (
    select case when moved.part = 'lining' then exists (
      select from public.product_model_cost_items as other
      where other.product_model_id = models.id and other.part = 'fabric' and lower(other.name) = 'puring'
    ) else exists (
      select from public.product_model_cost_items as other
      where other.product_model_id = models.id and other.part in ('supply', 'other') and lower(other.name) = 'bordir'
    ) or exists (
      select from private.standard_costs_on(models.brand_id, models.cut_on) as standards
      where lower(standards.name) = 'bordir'
    ) or exists (
      select from public.supply_usages as usages
      join public.supplies on supplies.id = usages.supply_id
      join public.supply_types as types on types.id = supplies.supply_type_id
      where usages.product_model_id = models.id and usages.voided_at is null
        and 'bordir' in (lower(trim(supplies.name)), lower(trim(types.name)))
    ) end as is_taken
  ) as taken
  where moved.part in ('lining', 'embroidery')
) as renamed
where items.id = renamed.id;

alter table public.product_model_cost_items
  add constraint product_model_cost_items_part_check check (part not in ('lining', 'embroidery'));

insert into private.secret_columns (table_name, column_name, permission)
values ('product_model_cost_items', 'unit', 'view_cost');
update private.draft_forms set secret_fields = '{"rows": "view_cost", "fabrics": "view_cost"}'
where form_name = 'cost_sheet';

create function private.to_yards(quantity numeric, unit public.quantity_unit) returns numeric
language sql immutable set search_path = ''
as $$
  select case unit
    when 'meter' then round(quantity * 100 / 91.44, 4)
    when 'centimeter' then round(quantity / 91.44, 4)
    else quantity
  end
$$;

create function private.is_lining(fabric_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select concat_ws(' ', types.name, fabrics.name) ~* '(puring|furing|vuring)'
  from public.fabrics
  join public.fabric_types as types on types.id = fabrics.fabric_type_id
  where fabrics.id = is_lining.fabric_id
$$;

create view private.cut_fabrics as
  select
    usages.product_model_id,
    lots.fabric_id,
    usages.quantity,
    lots.unit_price,
    round(usages.quantity * lots.unit_price) as total,
    lots.fabric_id <> models.main_fabric_id and private.is_lining(lots.fabric_id) as is_lining
  from public.fabric_usages as usages
  join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
  join public.product_models as models on models.id = usages.product_model_id;

create function private.is_fabric_recorded(product_model_id uuid, name text) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from private.cut_fabrics as used
    join public.fabrics on fabrics.id = used.fabric_id
    join public.product_models as models on models.id = used.product_model_id
    join public.fabrics as main on main.id = models.main_fabric_id
    cross join lateral (
      select lower(is_fabric_recorded.name) = lower(trim(left(main.name, 60))) as is_main
    ) as typed
    where used.product_model_id = is_fabric_recorded.product_model_id and (
      lower(trim(left(fabrics.name, 60))) = lower(is_fabric_recorded.name)
      or (typed.is_main and not used.is_lining)
      or (not typed.is_main and used.is_lining and not exists (
        select from public.fabrics as known
        where known.brand_id = models.brand_id and lower(trim(left(known.name, 60))) = lower(is_fabric_recorded.name)
          and not private.is_lining(known.id)
      ))
    )
  )
$$;

create or replace view private.model_cost_items as
  select
    items.product_model_id, items.part, items.name, items.quantity, items.unit_price, items.for_pieces, items.sort_order,
    false as is_standard, items.unit
  from public.product_model_cost_items as items
  union all
  select
    models.id, 'supply', standards.name, standards.quantity, standards.unit_price, 1, 1000 + standards.sort_order, true, null
  from public.product_models as models
  cross join lateral private.standard_costs_on(models.brand_id, models.cut_on) as standards
  where not exists (
    select from public.product_model_cost_items as items
    where items.product_model_id = models.id and items.part = 'supply' and lower(items.name) = lower(standards.name)
  )
  and not exists (
    select from public.product_model_costs as kept
    where kept.product_model_id = models.id and kept.without_supplies
  );

create or replace view private.counted_cost_items as
  select
    items.product_model_id, items.part, items.name, items.quantity, items.unit_price, items.for_pieces, items.sort_order,
    items.is_standard,
    counted.pieces as counted_pieces,
    round(
      private.to_yards(items.quantity, items.unit) * items.unit_price * counted.pieces / items.for_pieces
    )::bigint as total,
    items.unit
  from private.model_cost_items as items
  cross join lateral (
    select greatest(outcomes.pieces, 1) as pieces, outcomes.rejected
    from private.model_outcomes as outcomes
    where outcomes.product_model_id = items.product_model_id
  ) as cut
  cross join lateral (
    select case items.part
      when 'fabric' then case when private.is_fabric_recorded(items.product_model_id, items.name)
        then 0 else cut.pieces end
      when 'supply' then case when exists (
        select from public.supply_usages as usages
        join public.supplies on supplies.id = usages.supply_id
        join public.supply_types as types on types.id = supplies.supply_type_id
        where usages.product_model_id = items.product_model_id and usages.voided_at is null
          and lower(items.name) in (lower(trim(supplies.name)), lower(trim(types.name)))
      ) then 0 else cut.pieces end
      when 'cutting' then case when exists (
        select from public.cutting_wages as wages
        where wages.product_model_id = items.product_model_id and wages.rate is not null
      ) then 0 else cut.pieces end
      when 'sewing' then greatest(cut.pieces - (
        select coalesce(sum(parts.quantity), 0)
        from public.sewing_cards as cards
        join public.sewing_card_items as parts on parts.sewing_card_id = cards.id
        where cards.product_model_id = items.product_model_id and cards.voided_at is null
      ), 0)
      when 'finishing' then (
        select case when count(*) = 0 then cut.pieces
          else greatest(cut.pieces - cut.rejected - max(done.quantity), 0) end
        from (
          select sum(logs.quantity) as quantity
          from public.finishing_work_logs as logs
          where logs.product_model_id = items.product_model_id and logs.voided_at is null
          group by logs.finishing_task_id
        ) as done
      )
      else cut.pieces
    end::integer as pieces
  ) as counted;

create or replace view private.product_model_costs as
  select
    models.id as product_model_id,
    models.brand_id,
    outcome.pieces,
    spent.fabric as fabric_cost,
    coalesce(known.amount, case when missing.unpriced = 0 then
      round(spent.total::numeric / nullif(divided.pieces, 0))::bigint
    end) as unit_cost,
    spent.supply as supply_cost,
    spent.sewing as sewing_cost,
    0::bigint as lining_cost,
    0::bigint as embroidery_cost,
    spent.finishing as finishing_cost,
    spent.total as total_cost,
    outcome.passed,
    outcome.rejected,
    outcome.is_final or known.amount is not null as is_final,
    case when outcome.is_final and missing.unpriced = 0 and known.amount is null then
      round(spent.total::numeric / nullif(outcome.passed, 0) - spent.total::numeric / nullif(outcome.pieces, 0))::bigint
    end as reject_loss,
    missing.unpriced,
    spent.cutting as cutting_cost,
    known.amount as known_cost,
    coalesce(kept.without_supplies, false) as without_supplies,
    coalesce(kept.without_finishing, false) as without_finishing,
    spent.other as other_cost,
    unknown.gaps as unknown_parts
  from public.product_models as models
  join public.fabrics on fabrics.id = models.main_fabric_id
  join private.model_outcomes as outcome on outcome.product_model_id = models.id
  left join public.product_model_costs as kept on kept.product_model_id = models.id
  cross join lateral (
    select
      coalesce(sum(items.total) filter (where items.part = 'fabric'), 0) as fabric,
      coalesce(sum(items.total) filter (where items.part = 'supply'), 0) as supply,
      coalesce(sum(items.total) filter (where items.part = 'cutting'), 0) as cutting,
      coalesce(sum(items.total) filter (where items.part = 'sewing'), 0) as sewing,
      coalesce(sum(items.total) filter (
        where items.part = 'fabric' and lower(items.name) = lower(trim(left(fabrics.name, 60)))
      ), 0) as main_fabric,
      coalesce(sum(items.total) filter (where items.part = 'supply' and items.name !~* '^bordir'), 0) as own_supply,
      coalesce(sum(items.total) filter (where items.part = 'finishing'), 0) as finishing,
      coalesce(sum(items.total) filter (where items.part = 'other'), 0) as other,
      coalesce(sum(items.total) filter (where not items.is_standard), 0) as own
    from private.counted_cost_items as items
    where items.product_model_id = models.id
  ) as typed
  cross join lateral (
    select
      (
        select coalesce(sum(used.total), 0) from private.cut_fabrics as used
        where used.product_model_id = models.id
      ) as fabric,
      (
        select coalesce(sum(round(taken.quantity * lots.total_price / lots.quantity)), 0)
        from public.supply_usages as usages
        join public.supply_usage_lots as taken on taken.supply_usage_id = usages.id
        join public.supply_lots as lots on lots.id = taken.supply_lot_id
        where usages.product_model_id = models.id and usages.voided_at is null
      ) as supply,
      (
        select coalesce(sum(outcome.pieces * wages.rate), 0)
        from public.cutting_wages as wages
        where wages.product_model_id = models.id
      ) as cutting,
      (
        select coalesce(sum(parts.quantity * coalesce(cards.corrected_rate, cards.wage_rate)), 0)
        from public.sewing_cards as cards
        join public.sewing_card_items as parts on parts.sewing_card_id = cards.id
        where cards.product_model_id = models.id and cards.voided_at is null
      ) as sewing,
      (
        select coalesce(sum(logs.quantity * coalesce(logs.corrected_rate, logs.rate)), 0)
        from public.finishing_work_logs as logs
        where logs.product_model_id = models.id and logs.voided_at is null
      ) as finishing
  ) as recorded
  cross join lateral (
    select
      parts.*,
      parts.fabric + parts.supply + parts.cutting + parts.sewing + parts.finishing + parts.other as total
    from (
      select
        (recorded.fabric + typed.fabric)::bigint as fabric,
        (recorded.supply + typed.supply)::bigint as supply,
        (recorded.cutting + typed.cutting)::bigint as cutting,
        (recorded.sewing + typed.sewing)::bigint as sewing,
        (recorded.finishing + typed.finishing)::bigint as finishing,
        typed.other::bigint as other
    ) as parts
  ) as spent
  cross join lateral (
    select case
      when outcome.is_final then outcome.passed
      when outcome.pieces = 0 and typed.own > 0 then 1
      else outcome.pieces
    end as pieces
  ) as divided
  cross join lateral (
    select (
      select count(*)::integer
      from public.fabric_usages as usages
      join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
      where usages.product_model_id = models.id and lots.total_price is null
    ) + (
      select count(*)::integer
      from public.supply_usages as usages
      join public.supply_usage_lots as taken on taken.supply_usage_id = usages.id
      join public.supply_lots as lots on lots.id = taken.supply_lot_id
      where usages.product_model_id = models.id and usages.voided_at is null and lots.total_price is null
    ) as unpriced
  ) as missing
  cross join lateral (
    select array_remove(array[
      case when missing.unpriced > 0 then 'price' end,
      case when typed.main_fabric = 0 and not exists (
        select from private.cut_fabrics as used where used.product_model_id = models.id and not used.is_lining
      ) then 'fabric' end,
      case when not coalesce(kept.without_supplies, false) and not exists (
        select from public.supply_usages as usages
        where usages.product_model_id = models.id and usages.voided_at is null
      ) and (typed.own_supply = 0 or exists (
        select from private.model_cost_items as items
        where items.product_model_id = models.id and items.is_standard and items.quantity = 0
      )) then 'supply' end,
      case when spent.cutting = 0 then 'cutting' end,
      case when spent.sewing = 0 then 'sewing' end,
      case when spent.finishing = 0 and not coalesce(kept.without_finishing, false) then 'finishing' end
    ]::public.cost_gap[], null) as gaps
  ) as unknown
  cross join lateral (
    select case when cardinality(unknown.gaps) > 0 then kept.known_cost end as amount
  ) as known;

create or replace function private.recorded_costs(product_model_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'fabric', (
      select coalesce(jsonb_agg(to_jsonb(cut) order by cut.is_lining, cut.quantity desc, cut.name), '[]')
      from (
        select
          fabrics.name, fabrics.unit, used.is_lining, sum(used.quantity) as quantity, used.unit_price,
          sum(used.total)::bigint as total
        from private.cut_fabrics as used
        join public.fabrics on fabrics.id = used.fabric_id
        where used.product_model_id = recorded_costs.product_model_id
        group by fabrics.id, used.is_lining, used.unit_price
      ) as cut
    ),
    'supply', (
      select coalesce(jsonb_agg(to_jsonb(used) order by used.name), '[]')
      from (
        select
          supplies.name, supplies.unit, sum(taken.quantity) as quantity,
          case when bool_and(lots.total_price is not null) then
            sum(round(taken.quantity * lots.total_price / lots.quantity))::bigint
          end as total
        from public.supply_usages as usages
        join public.supplies on supplies.id = usages.supply_id
        join public.supply_usage_lots as taken on taken.supply_usage_id = usages.id
        join public.supply_lots as lots on lots.id = taken.supply_lot_id
        where usages.product_model_id = recorded_costs.product_model_id and usages.voided_at is null
        group by supplies.id
      ) as used
    ),
    'sewing', (
      select coalesce(jsonb_agg(to_jsonb(sewn) order by sewn.quantity desc, sewn.rate), '[]')
      from (
        select coalesce(cards.corrected_rate, cards.wage_rate) as rate, sum(parts.quantity)::integer as quantity
        from public.sewing_cards as cards
        join public.sewing_card_items as parts on parts.sewing_card_id = cards.id
        where cards.product_model_id = recorded_costs.product_model_id and cards.voided_at is null
        group by coalesce(cards.corrected_rate, cards.wage_rate)
      ) as sewn
    )
  )
$$;

