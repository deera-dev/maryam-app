create function private.recorded_costs(product_model_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'fabric', (
      select coalesce(jsonb_agg(to_jsonb(used) order by used.quantity desc, used.name), '[]')
      from (
        select
          fabrics.name, fabrics.unit, sum(usages.quantity) as quantity, lots.unit_price,
          sum(round(usages.quantity * lots.unit_price))::bigint as total
        from public.fabric_usages as usages
        join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
        join public.fabric_colorways as colorways on colorways.id = lots.fabric_colorway_id
        join public.fabrics on fabrics.id = colorways.fabric_id
        where usages.product_model_id = recorded_costs.product_model_id
        group by fabrics.id, lots.unit_price
      ) as used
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

create function private.keep_cost_items(brand_id uuid, product_model_id uuid, items jsonb) returns void
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
declare
  cut_on date := (select models.cut_on from public.product_models as models where models.id = keep_cost_items.product_model_id);
begin
  if jsonb_array_length(keep_cost_items.items) > 100 then
    raise exception 'There are too many costs' using errcode = '23514';
  end if;

  delete from public.product_model_cost_items as kept
  where kept.product_model_id = keep_cost_items.product_model_id
    and not exists (
      select from jsonb_to_recordset(keep_cost_items.items) as typed (part public.cost_part, name text)
      where typed.part = kept.part and lower(trim(typed.name)) is not distinct from lower(kept.name)
    );

  delete from public.product_model_cost_items as kept
  using jsonb_to_recordset(keep_cost_items.items) as typed (part public.cost_part, name text, quantity numeric, unit_price bigint)
  where kept.product_model_id = keep_cost_items.product_model_id and kept.part = 'supply'
    and typed.part = 'supply' and lower(trim(typed.name)) = lower(kept.name)
    and exists (
      select from private.standard_costs_on(keep_cost_items.brand_id, cut_on) as standards
      where lower(standards.name) = lower(kept.name)
        and standards.quantity > 0 and standards.quantity = typed.quantity and standards.unit_price = typed.unit_price
    );

  insert into public.product_model_cost_items as kept (
    brand_id, product_model_id, part, name, quantity, unit_price, for_pieces, sort_order
  )
  select
    keep_cost_items.brand_id, keep_cost_items.product_model_id, line.part, private.clean_text(line.name),
    coalesce(line.quantity, 1), line.unit_price, coalesce(line.for_pieces, 1), entry.place::integer
  from jsonb_array_elements(keep_cost_items.items) with ordinality as entry (typed, place)
  cross join lateral jsonb_to_record(entry.typed) as line (
    part public.cost_part, name text, quantity numeric, unit_price bigint, for_pieces integer
  )
  where not exists (
    select from private.standard_costs_on(keep_cost_items.brand_id, cut_on) as standards
    where line.part = 'supply' and lower(standards.name) = lower(trim(line.name))
      and standards.quantity > 0 and standards.quantity = line.quantity and standards.unit_price = line.unit_price
  )
  on conflict (product_model_id, part, lower(name)) do update set
    name = excluded.name,
    quantity = excluded.quantity,
    unit_price = excluded.unit_price,
    for_pieces = excluded.for_pieces,
    sort_order = excluded.sort_order
  where (kept.name, kept.quantity, kept.unit_price, kept.for_pieces, kept.sort_order)
    is distinct from (excluded.name, excluded.quantity, excluded.unit_price, excluded.for_pieces, excluded.sort_order);
end
$$;

create function private.keep_product_costs(
  product_model_id uuid, items jsonb, note text, known_cost bigint, without_supplies boolean, without_finishing boolean
) returns void
language plpgsql set search_path = ''
as $$
declare
  model_brand_id uuid;
begin
  select models.brand_id into model_brand_id
  from public.product_models as models where models.id = keep_product_costs.product_model_id;
  perform private.require_brand(model_brand_id, '{}');
  perform private.require_permission(model_brand_id, 'view_cost');
  perform private.lock_kept_model(model_brand_id, keep_product_costs.product_model_id);

  insert into public.product_model_costs as kept (
    brand_id, product_model_id, note, known_cost, without_supplies, without_finishing
  )
  values (
    model_brand_id, keep_product_costs.product_model_id, private.clean_text(keep_product_costs.note),
    keep_product_costs.known_cost, keep_product_costs.without_supplies, keep_product_costs.without_finishing
  )
  on conflict on constraint product_model_costs_product_model_id_key do update set
    note = excluded.note,
    known_cost = excluded.known_cost,
    without_supplies = excluded.without_supplies,
    without_finishing = excluded.without_finishing;

  perform private.keep_cost_items(model_brand_id, keep_product_costs.product_model_id, keep_product_costs.items);
end
$$;

drop function public.get_product_costs(uuid);
create function public.get_product_costs(product_model_id uuid) returns table (
  code text,
  pieces integer,
  passed integer,
  rejected integer,
  status public.cost_status,
  fabric_cost bigint,
  supply_cost bigint,
  cutting_cost bigint,
  cutting_spreads integer,
  cutting_rate bigint,
  sewing_cost bigint,
  lining_cost bigint,
  embroidery_cost bigint,
  finishing_cost bigint,
  other_cost bigint,
  total_cost bigint,
  unit_cost bigint,
  reject_loss bigint,
  unpriced integer,
  fixed_cost bigint,
  production_cost bigint,
  cost_so_far bigint,
  gaps public.cost_gap[],
  main_fabric jsonb,
  records jsonb,
  items jsonb,
  fixed_costs jsonb,
  store_costs jsonb,
  finishing_tasks jsonb,
  reject_reasons jsonb,
  typed jsonb
)
language sql stable security definer set search_path = ''
as $$
  select
    models.code, costs.pieces, costs.passed, costs.rejected,
    (case when costs.is_final then 'final' else 'provisional' end)::public.cost_status,
    costs.fabric_cost, costs.supply_cost, costs.cutting_cost, wages.spreads, wages.rate,
    costs.sewing_cost, costs.lining_cost, costs.embroidery_cost, costs.finishing_cost, costs.other_cost,
    costs.total_cost, costs.unit_cost, costs.reject_loss, costs.unpriced,
    costs.fixed_cost, costs.production_cost, costs.cost_so_far, costs.gaps,
    jsonb_build_object('name', fabrics.name, 'unit', fabrics.unit),
    private.recorded_costs(models.id),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'part', items.part, 'name', items.name, 'quantity', items.quantity, 'unit_price', items.unit_price,
          'for_pieces', items.for_pieces, 'counted_pieces', items.counted_pieces, 'total', items.total,
          'is_standard', items.is_standard, 'standard_quantity', standards.quantity, 'standard_price', standards.unit_price
        )
        order by items.part, items.sort_order, items.name
      ), '[]')
      from private.counted_cost_items as items
      left join private.standard_costs_on(models.brand_id, models.cut_on) as standards
        on items.part = 'supply' and lower(standards.name) = lower(items.name)
      where items.product_model_id = models.id
    ),
    private.production_fixed_costs(costs.fixed_cost_sheet_id),
    private.store_costs(costs.fixed_cost_sheet_id, costs.production_cost),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', tasks.id, 'name', tasks.name, 'quantity', done.quantity, 'amount', done.amount)
        order by tasks.sort_order, tasks.name
      ), '[]')
      from (
        select
          logs.finishing_task_id,
          sum(logs.quantity) as quantity,
          sum(logs.quantity * coalesce(logs.corrected_rate, logs.rate)) as amount
        from public.finishing_work_logs as logs
        where logs.product_model_id = models.id and logs.voided_at is null
        group by logs.finishing_task_id
      ) as done
      join public.finishing_tasks as tasks on tasks.id = done.finishing_task_id
    ),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', reasons.id, 'name', reasons.name, 'quantity', ruined.quantity)
        order by ruined.quantity desc, reasons.name
      ), '[]')
      from (
        select found.reject_reason_id, sum(found.quantity) as quantity
        from (
          select lines.reject_reason_id, lines.quantity
          from public.sewing_cards as cards
          join public.inspections on inspections.sewing_card_id = cards.id and inspections.voided_at is null
          join public.inspection_items as lines
            on lines.inspection_id = inspections.id and lines.outcome = 'rejected'
          where cards.product_model_id = models.id
          union all
          select defects.reject_reason_id, defects.quantity
          from public.finishing_defects as defects
          join public.product_items as items on items.id = defects.product_item_id
          where items.product_model_id = models.id and defects.outcome = 'rejected' and defects.voided_at is null
        ) as found
        group by found.reject_reason_id
      ) as ruined
      join public.reject_reasons as reasons on reasons.id = ruined.reject_reason_id
    ),
    (
      select jsonb_build_object(
        'note', kept.note, 'known_cost', kept.known_cost,
        'counts_known', costs.known_cost is not null,
        'without_supplies', kept.without_supplies, 'without_finishing', kept.without_finishing
      )
      from public.product_model_costs as kept where kept.product_model_id = models.id
    )
  from private.full_model_costs as costs
  join public.product_models as models on models.id = costs.product_model_id
  join public.fabrics on fabrics.id = models.main_fabric_id
  left join public.cutting_wages as wages on wages.product_model_id = models.id
  where costs.product_model_id = get_product_costs.product_model_id
    and private.holds_permission(costs.brand_id, 'view_cost')
$$;

drop function public.save_product_costs(uuid, public.cost_basis, bigint, bigint, text, uuid, uuid, bigint, boolean, boolean);
create function public.save_product_costs(
  product_model_id uuid,
  items jsonb,
  note text default null,
  known_cost bigint default null,
  without_supplies boolean default false,
  without_finishing boolean default false,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.keep_product_costs(
    save_product_costs.product_model_id, save_product_costs.items, save_product_costs.note,
    save_product_costs.known_cost, save_product_costs.without_supplies, save_product_costs.without_finishing
  );
  perform private.finish_draft(save_product_costs.draft_id, save_product_costs.editing_key);
end
$$;

create function public.preview_product_costs(
  product_model_id uuid,
  items jsonb,
  known_cost bigint default null,
  without_supplies boolean default false,
  without_finishing boolean default false
) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  counted jsonb;
begin
  begin
    perform private.keep_product_costs(
      preview_product_costs.product_model_id, preview_product_costs.items, null,
      preview_product_costs.known_cost, preview_product_costs.without_supplies, preview_product_costs.without_finishing
    );
    select to_jsonb(costs) into counted
    from public.get_product_costs(preview_product_costs.product_model_id) as costs;
    raise exception 'Nothing of a preview is kept' using errcode = 'PV001';
  exception when sqlstate 'PV001' then
    return counted;
  end;
end
$$;

do $$
declare
  definition text := pg_get_functiondef('public.list_product_costs'::regproc);
  counted text := 'sorted.lining_cost + sorted.embroidery_cost';
begin
  if strpos(definition, counted) = 0 then
    raise exception 'The list of costs changed';
  end if;
  execute replace(definition, counted, counted || ' + sorted.other_cost');
end
$$;

revoke execute on function public.get_product_costs, public.save_product_costs, public.preview_product_costs from public, anon;
grant execute on function public.get_product_costs, public.save_product_costs, public.preview_product_costs to authenticated;
