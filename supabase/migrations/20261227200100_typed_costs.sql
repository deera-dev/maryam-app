create type public.cost_part as enum (
  'fabric', 'supply', 'cutting', 'sewing', 'lining', 'embroidery', 'finishing', 'other'
);

create table public.product_model_cost_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null,
  part public.cost_part not null,
  name text check (name = trim(name) and length(name) between 1 and 60),
  quantity numeric(12, 4) not null default 1 check (quantity >= 0),
  unit_price bigint not null check (unit_price between 0 and 100000000000),
  for_pieces integer not null default 1 check (for_pieces between 1 and 1000000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  check ((name is not null) = (part in ('fabric', 'supply', 'other')))
);

create unique index product_model_cost_items_name_key
on public.product_model_cost_items (product_model_id, part, lower(name)) nulls not distinct;
create index product_model_cost_items_brand_id_idx on public.product_model_cost_items (brand_id);
create index product_model_cost_items_model_idx on public.product_model_cost_items (product_model_id, brand_id);
create index product_model_cost_items_created_by_idx on public.product_model_cost_items (created_by);

alter table public.product_model_cost_items enable row level security;
grant select (id, brand_id, product_model_id, part, name, created_at, created_by)
on public.product_model_cost_items to authenticated;
create policy "managers read typed costs of their brands" on public.product_model_cost_items for select to authenticated
using (brand_id in (select private.managed_brand_ids()));
create trigger write_audit_log after insert or update or delete on public.product_model_cost_items
for each row execute function private.write_audit_log('product_model_id');

insert into private.secret_columns (table_name, column_name, permission)
select 'product_model_cost_items', secret.name, 'view_cost'
from unnest(array['quantity', 'unit_price', 'for_pieces']) as secret (name);
insert into private.history_parents (child_table, parent_table, roles) values
  ('product_model_cost_items', 'product_models', '{}');
insert into private.history_tables (table_name, place, parts) values
  ('product_model_cost_items', 'main', '{products}');
do $$
begin
  execute 'create or replace view private.record_names as '
    || rtrim(pg_get_viewdef('private.record_names'::regclass), ';')
    || $names$
      union all
      select items.id, items.name from public.product_model_cost_items as items where items.name is not null
    $names$;
end
$$;
update private.draft_forms set secret_fields = '{"items": "view_cost", "known_cost": "view_cost"}'
where form_name = 'product_costs';

insert into public.product_model_cost_items (brand_id, product_model_id, part, unit_price, for_pieces, created_by)
select
  kept.brand_id, kept.product_model_id, typed.part, typed.amount,
  case kept.basis when 'total' then greatest(coalesce((
    select sum(results.quantity) from public.cutting_results as results
    where results.product_model_id = kept.product_model_id
  ), 1), 1) else 1 end,
  kept.created_by
from public.product_model_costs as kept
cross join lateral (values
  ('lining'::public.cost_part, kept.lining_cost), ('embroidery'::public.cost_part, kept.embroidery_cost)
) as typed (part, amount)
where typed.amount > 0;
alter table public.product_model_costs alter column basis set default 'per_piece';

create view private.model_outcomes as
  select
    models.id as product_model_id,
    cut.pieces,
    counted.passed,
    counted.rejected,
    cut.pieces > 0 and counted.passed + counted.rejected = cut.pieces as is_final
  from public.product_models as models
  cross join lateral (
    select coalesce(sum(results.quantity), 0)::integer as pieces
    from public.cutting_results as results
    where results.product_model_id = models.id
  ) as cut
  cross join lateral (
    select
      (
        select coalesce(sum(lines.received_quantity), 0)::integer
        from public.finishing_batches as batches
        join public.finishing_batch_items as lines on lines.finishing_batch_id = batches.id
        join public.product_items as items on items.id = lines.product_item_id
        where items.product_model_id = models.id and batches.voided_at is null
      ) as passed,
      (
        select coalesce(sum(lines.quantity), 0)::integer
        from public.sewing_cards as cards
        join public.inspections on inspections.sewing_card_id = cards.id and inspections.voided_at is null
        join public.inspection_items as lines on lines.inspection_id = inspections.id and lines.outcome = 'rejected'
        where cards.product_model_id = models.id
      ) + (
        select coalesce(sum(defects.quantity), 0)::integer
        from public.finishing_defects as defects
        join public.product_items as items on items.id = defects.product_item_id
        where items.product_model_id = models.id and defects.outcome = 'rejected' and defects.voided_at is null
      ) as rejected
  ) as counted;

create view private.model_cost_items as
  select
    items.product_model_id, items.part, items.name, items.quantity, items.unit_price, items.for_pieces, items.sort_order,
    false as is_standard
  from public.product_model_cost_items as items
  union all
  select
    models.id, 'supply', standards.name, standards.quantity, standards.unit_price, 1, 1000 + standards.sort_order, true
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

create view private.counted_cost_items as
  select
    items.*,
    counted.pieces as counted_pieces,
    round(items.quantity * items.unit_price * counted.pieces / items.for_pieces)::bigint as total
  from private.model_cost_items as items
  cross join lateral (
    select greatest(outcomes.pieces, 1) as pieces, outcomes.rejected
    from private.model_outcomes as outcomes
    where outcomes.product_model_id = items.product_model_id
  ) as cut
  cross join lateral (
    select case items.part
      when 'fabric' then case when exists (
        select from public.fabric_usages as usages where usages.product_model_id = items.product_model_id
      ) then 0 else cut.pieces end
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
    spent.lining as lining_cost,
    spent.embroidery as embroidery_cost,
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
  join private.model_outcomes as outcome on outcome.product_model_id = models.id
  left join public.product_model_costs as kept on kept.product_model_id = models.id
  cross join lateral (
    select
      coalesce(sum(items.total) filter (where items.part = 'fabric'), 0) as fabric,
      coalesce(sum(items.total) filter (where items.part = 'supply'), 0) as supply,
      coalesce(sum(items.total) filter (where items.part = 'cutting'), 0) as cutting,
      coalesce(sum(items.total) filter (where items.part = 'sewing'), 0) as sewing,
      coalesce(sum(items.total) filter (where items.part = 'lining'), 0) as lining,
      coalesce(sum(items.total) filter (where items.part = 'embroidery'), 0) as embroidery,
      coalesce(sum(items.total) filter (where items.part = 'finishing'), 0) as finishing,
      coalesce(sum(items.total) filter (where items.part = 'other'), 0) as other,
      coalesce(sum(items.total) filter (where not items.is_standard), 0) as own
    from private.counted_cost_items as items
    where items.product_model_id = models.id
  ) as typed
  cross join lateral (
    select
      (
        select coalesce(sum(round(usages.quantity * lots.unit_price)), 0)
        from public.fabric_usages as usages
        join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
        where usages.product_model_id = models.id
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
      parts.fabric + parts.supply + parts.cutting + parts.sewing + parts.lining + parts.embroidery
        + parts.finishing + parts.other as total
    from (
      select
        (recorded.fabric + typed.fabric)::bigint as fabric,
        (recorded.supply + typed.supply)::bigint as supply,
        (recorded.cutting + typed.cutting)::bigint as cutting,
        (recorded.sewing + typed.sewing)::bigint as sewing,
        typed.lining::bigint as lining,
        typed.embroidery::bigint as embroidery,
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
      case when spent.fabric = 0 and not exists (
        select from public.fabric_usages as usages where usages.product_model_id = models.id
      ) then 'fabric' end,
      case when not coalesce(kept.without_supplies, false) and not exists (
        select from public.supply_usages as usages
        where usages.product_model_id = models.id and usages.voided_at is null
      ) and (spent.supply = 0 or exists (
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

create or replace view private.full_model_costs as
  select
    costs.product_model_id,
    costs.brand_id,
    costs.pieces,
    costs.fabric_cost,
    costs.unit_cost,
    costs.supply_cost,
    costs.sewing_cost,
    costs.lining_cost,
    costs.embroidery_cost,
    costs.finishing_cost,
    costs.total_cost,
    costs.passed,
    costs.rejected,
    costs.is_final,
    costs.reject_loss,
    costs.unpriced,
    costs.cutting_cost,
    sheet.id as fixed_cost_sheet_id,
    added.amount as fixed_cost,
    case when cardinality(missing.gaps) = 0 then costs.unit_cost + added.amount end as production_cost,
    costs.unit_cost + coalesce(added.amount, 0) as cost_so_far,
    missing.gaps,
    costs.known_cost,
    costs.other_cost
  from private.product_model_costs as costs
  join public.product_models as models on models.id = costs.product_model_id
  left join lateral (
    select sheets.id
    from public.fixed_cost_sheets as sheets
    where sheets.brand_id = costs.brand_id and sheets.voided_at is null and sheets.starts_on <= models.cut_on
    order by sheets.starts_on desc
    limit 1
  ) as sheet on true
  cross join lateral (
    select case when sheet.id is not null then coalesce(sum(lines.amount), 0)::bigint end as amount
    from public.fixed_costs as lines
    where lines.fixed_cost_sheet_id = sheet.id and lines.location_id is null
  ) as added
  cross join lateral (
    select case when costs.known_cost is null then costs.unknown_parts else '{}' end
      || case when sheet.id is null then array['fixed_cost'::public.cost_gap] else '{}' end as gaps
  ) as missing;
