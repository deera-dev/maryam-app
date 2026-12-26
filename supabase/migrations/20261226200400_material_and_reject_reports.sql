create function private.material_facts(brand_id uuid) returns table (
  product_model_id uuid, material_kind text, material_id uuid, name text, unit text, day date, quantity numeric, cost numeric
)
language sql stable set search_path = ''
as $$
  select
    models.id, 'fabric', fabrics.id, fabrics.name, fabrics.unit::text, models.cut_on, usages.quantity,
    round(usages.quantity * lots.unit_price)
  from public.fabric_usages as usages
  join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
  join public.fabrics on fabrics.id = lots.fabric_id
  join public.product_models as models on models.id = usages.product_model_id and models.voided_at is null
  where usages.brand_id = material_facts.brand_id
  union all
  select
    models.id, 'supply', supplies.id, supplies.name, supplies.unit::text, usages.used_on, taken.quantity,
    round(taken.quantity * lots.total_price / lots.quantity)
  from public.supply_usages as usages
  join public.supply_usage_lots as taken on taken.supply_usage_id = usages.id
  join public.supply_lots as lots on lots.id = taken.supply_lot_id
  join public.supplies on supplies.id = usages.supply_id
  join public.product_models as models on models.id = usages.product_model_id and models.voided_at is null
  where usages.brand_id = material_facts.brand_id and usages.voided_at is null
$$;

create function private.reject_facts(brand_id uuid) returns table (
  id uuid,
  record_kind text,
  record_id uuid,
  document_number text,
  day date,
  product_model_id uuid,
  fabric_colorway_id uuid,
  maker_id uuid,
  maker_name text,
  reject_reason_id uuid,
  quantity integer
)
language sql stable set search_path = ''
as $$
  select
    lines.id, 'sewing_card', cards.id, cards.number, inspections.inspected_on, cards.product_model_id,
    results.fabric_colorway_id, coalesce(cards.worker_id, cards.sewing_workshop_id),
    concat_ws(' · ', cards.maker_code, cards.maker_name), lines.reject_reason_id, lines.quantity
  from public.inspections
  join public.inspection_items as lines on lines.inspection_id = inspections.id and lines.outcome = 'rejected'
  join public.sewing_card_items as parts on parts.id = lines.sewing_card_item_id
  join public.cutting_results as results on results.id = parts.cutting_result_id
  join private.sewing_card_details as cards on cards.id = inspections.sewing_card_id
  where inspections.brand_id = reject_facts.brand_id and inspections.voided_at is null
  union all
  select
    defects.id, 'finishing_defect', items.product_model_id, cards.number, defects.found_on, items.product_model_id,
    items.fabric_colorway_id, coalesce(cards.worker_id, cards.sewing_workshop_id),
    nullif(concat_ws(' · ', cards.maker_code, cards.maker_name), ''), defects.reject_reason_id, defects.quantity
  from public.finishing_defects as defects
  join public.product_items as items on items.id = defects.product_item_id
  left join private.sewing_card_details as cards on cards.id = defects.sewing_card_id
  where defects.brand_id = reject_facts.brand_id and defects.voided_at is null and defects.outcome = 'rejected'
$$;

create function private.materials_report(
  brand_id uuid,
  counted_by public.report_grouping,
  search text,
  from_day date,
  until_day date,
  place_ids uuid[],
  of_id uuid
) returns setof private.report_row
language plpgsql stable set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(materials_report.brand_id, '{finance}');
  if not private.holds_permission(materials_report.brand_id, 'view_cost') then
    raise exception 'Costs are closed' using errcode = '42501';
  end if;
  perform private.require_grouping(materials_report.counted_by, '{fabric,supply,month,model}');

  return query
  with facts as (
    select
      used.*,
      models.code,
      case materials_report.counted_by
        when 'month' then to_char(used.day, 'YYYY-MM')
        when 'model' then used.product_model_id::text
        else used.material_id::text
      end as group_id
    from private.material_facts(materials_report.brand_id) as used
    join public.product_models as models on models.id = used.product_model_id
    where private.is_day_within(used.day, materials_report.from_day, materials_report.until_day)
      and (materials_report.counted_by not in ('fabric', 'supply') or used.material_kind = materials_report.counted_by::text)
      and concat_ws(' ', models.code, used.name) ilike private.search_pattern(materials_report.search)
      and (of_id is null or of_id in (used.material_id, used.product_model_id))
  )
  select
    facts.group_id,
    case materials_report.counted_by when 'model' then min(facts.code) when 'month' then null else min(facts.name) end,
    case when materials_report.counted_by = 'model' then private.period_label(facts.group_id::uuid) end,
    case when materials_report.counted_by = 'month' then date_trunc('month', min(facts.day))::date end,
    case when materials_report.counted_by in ('fabric', 'supply') then min(facts.unit) end,
    null::text,
    case when materials_report.counted_by <> 'month' then facts.group_id::uuid end,
    jsonb_build_object(
      'quantity', case when materials_report.counted_by in ('fabric', 'supply') then sum(facts.quantity) end,
      'models', case when materials_report.counted_by <> 'model' then count(distinct facts.product_model_id) end,
      'fabric_cost', case when materials_report.counted_by in ('month', 'model') then
        coalesce(sum(facts.cost) filter (where facts.material_kind = 'fabric'), 0)
      end,
      'supply_cost', case when materials_report.counted_by in ('month', 'model') then
        coalesce(sum(facts.cost) filter (where facts.material_kind = 'supply'), 0)
      end,
      'cost', sum(facts.cost)
    )
  from facts
  group by facts.group_id;
end
$$;

create function private.rejects_report(
  brand_id uuid,
  counted_by public.report_grouping,
  search text,
  from_day date,
  until_day date,
  place_ids uuid[],
  of_id uuid
) returns setof private.report_row
language plpgsql stable set search_path = ''
as $$
#variable_conflict use_column
declare
  shows_cost boolean := coalesce(private.holds_permission(rejects_report.brand_id, 'view_cost'), false);
begin
  perform private.require_brand(rejects_report.brand_id, '{finance}');
  perform private.require_grouping(rejects_report.counted_by, '{worker,reason,supplier,model,month,document}');

  return query
  with costs as materialized (
    select costs.product_model_id, costs.total_cost::numeric / nullif(costs.pieces, 0) as per_piece
    from private.product_model_costs as costs
    where shows_cost and costs.brand_id = rejects_report.brand_id
  ), facts as (
    select
      found.*,
      models.code,
      reasons.name as reason,
      reasons.is_sewing_fault,
      suppliers.name as supplier_name,
      round(found.quantity * costs.per_piece) as loss,
      case rejects_report.counted_by
        when 'worker' then coalesce(found.maker_id::text, 'unknown')
        when 'reason' then found.reject_reason_id::text
        when 'supplier' then suppliers.id::text
        when 'model' then found.product_model_id::text
        when 'month' then to_char(found.day, 'YYYY-MM')
        else found.id::text
      end as group_id
    from private.reject_facts(rejects_report.brand_id) as found
    join public.product_models as models on models.id = found.product_model_id
    join public.reject_reasons as reasons on reasons.id = found.reject_reason_id
    join public.fabric_colorways as colorways on colorways.id = found.fabric_colorway_id
    join public.fabrics on fabrics.id = colorways.fabric_id
    join public.suppliers on suppliers.id = fabrics.supplier_id
    left join costs on costs.product_model_id = found.product_model_id
    where private.is_day_within(found.day, rejects_report.from_day, rejects_report.until_day)
      and concat_ws(' ', models.code, reasons.name, suppliers.name, found.maker_name, found.document_number)
        ilike private.search_pattern(rejects_report.search)
      and (of_id is null or of_id in (found.maker_id, found.reject_reason_id, suppliers.id, found.product_model_id))
  )
  select
    facts.group_id,
    case rejects_report.counted_by
      when 'worker' then min(facts.maker_name)
      when 'reason' then min(facts.reason)
      when 'supplier' then min(facts.supplier_name)
      when 'model' then min(facts.code)
      when 'document' then coalesce(min(facts.document_number), min(facts.code))
    end,
    case rejects_report.counted_by
      when 'model' then private.period_label(facts.group_id::uuid)
      when 'document' then concat_ws(' · ', min(facts.code), min(facts.reason), min(facts.maker_name))
    end,
    case rejects_report.counted_by
      when 'month' then date_trunc('month', min(facts.day))::date
      when 'document' then min(facts.day)
    end,
    case when rejects_report.counted_by = 'reason' and bool_and(facts.is_sewing_fault) then 'sewing_fault' end,
    case when rejects_report.counted_by = 'document' then min(facts.record_kind) end,
    case
      when rejects_report.counted_by = 'document' then min(facts.record_id::text)::uuid
      when rejects_report.counted_by = 'month' or facts.group_id = 'unknown' then null
      else facts.group_id::uuid
    end,
    jsonb_build_object(
      'quantity', sum(facts.quantity),
      'sewing_faults', coalesce(sum(facts.quantity) filter (where facts.is_sewing_fault), 0),
      'loss', case when shows_cost then coalesce(sum(facts.loss), 0) end
    )
  from facts
  group by facts.group_id;
end
$$;

create or replace function private.report_rows(
  brand_id uuid,
  report public.report_kind,
  counted_by public.report_grouping,
  search text,
  from_day date,
  until_day date,
  place_ids uuid[],
  of_id uuid
) returns setof private.report_row
language plpgsql stable set search_path = ''
as $$
begin
  case report_rows.report
    when 'sales' then
      return query select * from private.sales_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
    when 'profit' then
      return query select * from private.profit_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
    when 'stock' then
      return query select * from private.stock_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
    when 'production' then
      return query select * from private.production_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
    when 'wages' then
      return query select * from private.wages_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
    when 'cash' then
      return query select * from private.cash_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
    when 'materials' then
      return query select * from private.materials_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
    when 'rejects' then
      return query select * from private.rejects_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
  end case;
end
$$;

create function public.get_key_numbers(brand_id uuid) returns table (
  sales_today bigint, cash bigint, low_supplies integer, profit_this_month bigint
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  if get_key_numbers.brand_id is null or get_key_numbers.brand_id not in (select private.owned_brand_ids()) then
    raise exception 'Only an owner sees these numbers' using errcode = '42501';
  end if;

  return query
  select
    (
      select coalesce(sum(sold.amount), 0)::bigint from private.sale_facts(get_key_numbers.brand_id, today, today) as sold
    ),
    (
      select coalesce(sum(movements.amount), 0)::bigint
      from public.cash_movements as movements where movements.brand_id = get_key_numbers.brand_id
    ),
    (
      select count(*)::integer
      from public.supplies
      cross join lateral (
        select coalesce(sum(lots.remaining), 0) as remaining from private.supply_stock as lots where lots.supply_id = supplies.id
      ) as stock
      where supplies.brand_id = get_key_numbers.brand_id
        and supplies.archived_at is null
        and private.supply_level(stock.remaining, supplies.minimum_quantity) <> 'enough'
    ),
    (
      select coalesce(sum((months.amounts ->> 'net_profit')::numeric), 0)::bigint
      from private.profit_report(
        get_key_numbers.brand_id, 'month', '', date_trunc('month', today)::date, today, '{}', null
      ) as months
    );
end
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  private.material_facts(uuid),
  private.reject_facts(uuid),
  private.materials_report(uuid, public.report_grouping, text, date, date, uuid[], uuid),
  private.rejects_report(uuid, public.report_grouping, text, date, date, uuid[], uuid)
from authenticated;
revoke execute on function public.get_key_numbers(uuid) from public, anon;
grant execute on function public.get_key_numbers(uuid) to authenticated;
