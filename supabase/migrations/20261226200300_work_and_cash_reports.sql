alter type public.report_grouping add value 'position' after 'stage';

create function private.pieces_in_stages(brand_id uuid) returns table (product_model_id uuid, stage text, quantity integer)
language sql stable set search_path = ''
as $$
  select results.product_model_id, 'uncarded', results.remaining
  from private.uncarded_results as results
  join public.product_models as models on models.id = results.product_model_id and models.voided_at is null
  where results.brand_id = pieces_in_stages.brand_id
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

create function private.production_facts(brand_id uuid) returns table (
  product_model_id uuid, day date, cut integer, sewn integer, passed integer, rejected integer, finished integer
)
language sql stable set search_path = ''
as $$
  select models.id, models.cut_on, results.quantity, 0, 0, 0, 0
  from public.cutting_results as results
  join public.product_models as models on models.id = results.product_model_id and models.voided_at is null
  where results.brand_id = production_facts.brand_id
  union all
  select cards.product_model_id, cards.handed_in_on, 0, items.quantity, 0, 0, 0
  from public.sewing_cards as cards
  join public.sewing_card_items as items on items.sewing_card_id = cards.id
  where cards.brand_id = production_facts.brand_id and cards.voided_at is null and cards.handed_in_on is not null
  union all
  select
    cards.product_model_id, inspections.inspected_on, 0, 0,
    case lines.outcome when 'passed' then lines.quantity else 0 end,
    case lines.outcome when 'rejected' then lines.quantity else 0 end, 0
  from public.inspections
  join public.inspection_items as lines on lines.inspection_id = inspections.id
  join public.sewing_cards as cards on cards.id = inspections.sewing_card_id
  where inspections.brand_id = production_facts.brand_id and inspections.voided_at is null
  union all
  select items.product_model_id, defects.found_on, 0, 0, 0, defects.quantity, 0
  from public.finishing_defects as defects
  join public.product_items as items on items.id = defects.product_item_id
  where defects.brand_id = production_facts.brand_id and defects.voided_at is null and defects.outcome = 'rejected'
  union all
  select
    items.product_model_id, (batches.received_at at time zone 'Asia/Jakarta')::date, 0, 0, 0, 0, lines.received_quantity
  from public.finishing_batches as batches
  join public.finishing_batch_items as lines on lines.finishing_batch_id = batches.id
  join public.product_items as items on items.id = lines.product_item_id
  where batches.brand_id = production_facts.brand_id and batches.voided_at is null and batches.received_at is not null
$$;

create function private.production_report(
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
  perform private.require_brand(production_report.brand_id, '{finance}');
  perform private.require_grouping(production_report.counted_by, '{stage,position,day,month,model}');

  if production_report.counted_by = 'stage' then
    return query
    select
      parts.stage, null::text, null::text, null::date, null::text, null::text, null::uuid,
      jsonb_build_object(
        'step', -array_position('{uncarded,at_sewer,to_inspect,in_repair,at_finishing,on_its_way}'::text[], parts.stage),
        'pieces', sum(parts.quantity),
        'models', count(distinct parts.product_model_id)
      )
    from private.pieces_in_stages(production_report.brand_id) as parts
    join public.product_models as models on models.id = parts.product_model_id
    where parts.quantity > 0 and models.code ilike private.search_pattern(production_report.search)
    group by parts.stage;
    return;
  end if;

  if production_report.counted_by = 'position' then
    return query
    select
      models.id::text, models.code, private.period_label(models.id), null::date, null::text, null::text, models.id,
      jsonb_build_object(
        'pieces', sum(parts.quantity),
        'uncarded', coalesce(sum(parts.quantity) filter (where parts.stage = 'uncarded'), 0),
        'at_sewer', coalesce(sum(parts.quantity) filter (where parts.stage = 'at_sewer'), 0),
        'to_inspect', coalesce(sum(parts.quantity) filter (where parts.stage = 'to_inspect'), 0),
        'in_repair', coalesce(sum(parts.quantity) filter (where parts.stage = 'in_repair'), 0),
        'at_finishing', coalesce(sum(parts.quantity) filter (where parts.stage = 'at_finishing'), 0),
        'on_its_way', coalesce(sum(parts.quantity) filter (where parts.stage = 'on_its_way'), 0)
      )
    from private.pieces_in_stages(production_report.brand_id) as parts
    join public.product_models as models on models.id = parts.product_model_id
    where parts.quantity > 0 and models.code ilike private.search_pattern(production_report.search)
    group by models.id;
    return;
  end if;

  return query
  with facts as (
    select
      done.*,
      models.code,
      case production_report.counted_by
        when 'day' then done.day::text
        when 'month' then to_char(done.day, 'YYYY-MM')
        else done.product_model_id::text
      end as group_id
    from private.production_facts(production_report.brand_id) as done
    join public.product_models as models on models.id = done.product_model_id
    where private.is_day_within(done.day, production_report.from_day, production_report.until_day)
      and models.code ilike private.search_pattern(production_report.search)
      and (of_id is null or of_id = done.product_model_id)
  )
  select
    facts.group_id,
    case when production_report.counted_by = 'model' then min(facts.code) end,
    case when production_report.counted_by = 'model' then private.period_label(facts.group_id::uuid) end,
    case production_report.counted_by
      when 'day' then min(facts.day)
      when 'month' then date_trunc('month', min(facts.day))::date
    end,
    null::text,
    null::text,
    case when production_report.counted_by = 'model' then facts.group_id::uuid end,
    jsonb_build_object(
      'cut', sum(facts.cut), 'sewn', sum(facts.sewn), 'passed', sum(facts.passed),
      'rejected', sum(facts.rejected), 'finished', sum(facts.finished)
    )
  from facts
  group by facts.group_id
  having sum(facts.cut + facts.sewn + facts.passed + facts.rejected + facts.finished) > 0;
end
$$;

create function private.wages_report(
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
  perform private.require_brand(wages_report.brand_id, '{finance}');
  perform private.require_grouping(wages_report.counted_by, '{payday,month,worker,document,advance}');

  if wages_report.counted_by = 'advance' then
    return query
    with moved as (
      select
        movements.worker_id,
        movements.occurred_on,
        case when movements.kind in ('opening', 'advance') then movements.amount else -movements.amount end as amount,
        movements.kind = 'opening' or coalesce(movements.occurred_on < wages_report.from_day, false) as is_earlier
      from public.cash_advance_movements as movements
      where movements.brand_id = wages_report.brand_id
        and movements.worker_id is not null
        and movements.voided_at is null
        and private.is_day_within(movements.occurred_on, null, wages_report.until_day)
        and (of_id is null or of_id = movements.worker_id)
    )
    select
      workers.id::text, concat_ws(' · ', workers.code, workers.name), null::text, null::date, null::text, null::text, workers.id,
      jsonb_build_object(
        'opening', coalesce(sum(moved.amount) filter (where moved.is_earlier), 0),
        'taken', coalesce(sum(moved.amount) filter (where not moved.is_earlier and moved.amount > 0), 0),
        'repaid', coalesce(-sum(moved.amount) filter (where not moved.is_earlier and moved.amount < 0), 0),
        'closing', sum(moved.amount)
      )
    from moved
    join public.workers on workers.id = moved.worker_id
    where concat_ws(' ', workers.code, workers.name) ilike private.search_pattern(wages_report.search)
    group by workers.id
    having sum(moved.amount) <> 0 or bool_or(not moved.is_earlier);
    return;
  end if;

  return query
  with slips as (
    select
      payments.*,
      concat_ws(' · ', workers.code, workers.name) as worker_name,
      payments.sewing_wage + payments.finishing_wage + payments.additions - payments.deductions as wage,
      case wages_report.counted_by
        when 'payday' then payments.pays_on::text
        when 'month' then to_char(payments.pays_on, 'YYYY-MM')
        when 'worker' then payments.worker_id::text
        else payments.id::text
      end as group_id
    from public.wage_payments as payments
    join public.workers on workers.id = payments.worker_id
    where payments.brand_id = wages_report.brand_id
      and payments.voided_at is null
      and private.is_day_within(payments.pays_on, wages_report.from_day, wages_report.until_day)
      and (of_id is null or of_id = payments.worker_id)
      and concat_ws(' ', workers.code, workers.name, payments.document_number)
        ilike private.search_pattern(wages_report.search)
  )
  select
    slips.group_id,
    case wages_report.counted_by when 'worker' then min(slips.worker_name) when 'document' then min(slips.document_number) end,
    case when wages_report.counted_by = 'document' then min(slips.worker_name) end,
    case wages_report.counted_by
      when 'month' then date_trunc('month', min(slips.pays_on))::date
      when 'worker' then null
      else min(slips.pays_on)
    end,
    case when bool_and(slips.paid_on is not null) then 'paid' else 'unpaid' end,
    case when wages_report.counted_by = 'document' then 'wage_payment' end,
    case when wages_report.counted_by in ('worker', 'document') then slips.group_id::uuid end,
    jsonb_build_object(
      'documents', count(*),
      'sewing', sum(slips.sewing_wage),
      'finishing', sum(slips.finishing_wage),
      'additions', sum(slips.additions),
      'deductions', sum(slips.deductions),
      'wage', sum(slips.wage),
      'repayment', sum(slips.repayment),
      'new_advances', sum(slips.new_advances),
      'transferred', sum(slips.transfer_amount),
      'unpaid', coalesce(sum(slips.transfer_amount) filter (where slips.paid_on is null), 0)
    )
  from slips
  group by slips.group_id;
end
$$;

create function private.cash_report(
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
  hides_salaries boolean := private.hidden_money_sources(cash_report.brand_id) <> '{}';
  whole_account boolean;
begin
  perform private.require_money(cash_report.brand_id);
  perform private.require_grouping(cash_report.counted_by, '{category,day,month,account,document}');
  whole_account := cash_report.counted_by = 'account' or exists (
    select from public.cash_accounts as accounts where accounts.id = of_id
  );

  return query
  with entries as (
    select
      flows.*,
      categories.name as category_name,
      categories.is_business_expense,
      accounts.name as account_name,
      sources.name as about,
      coalesce(sources.record_id, flows.source_id) as opened_id,
      case
        when not whole_account then flows.flow
        when (flows.amount > 0) = (flows.reversed_movement_id is null) then 'money_in'
        else 'money_out'
      end as side,
      whole_account and coalesce(flows.occurred_on < cash_report.from_day, false) as is_earlier,
      case cash_report.counted_by
        when 'category' then flows.cash_category_id::text
        when 'account' then flows.cash_account_id::text
        when 'day' then flows.occurred_on::text
        when 'month' then to_char(flows.occurred_on, 'YYYY-MM')
        else flows.id::text
      end as group_id
    from private.cash_flows as flows
    join public.cash_categories as categories on categories.id = flows.cash_category_id
    join public.cash_accounts as accounts on accounts.id = flows.cash_account_id
    left join private.cash_source_names as sources
      on cash_report.counted_by = 'document' and sources.source_type = flows.source_type and sources.source_id = flows.source_id
    where flows.brand_id = cash_report.brand_id
      and (cash_report.counted_by = 'account' or flows.source_type <> all (private.hidden_money_sources(cash_report.brand_id)))
      and (whole_account or flows.flow <> 'internal')
      and private.is_day_within(
        flows.occurred_on, case when cash_report.counted_by <> 'account' then cash_report.from_day end, cash_report.until_day
      )
      and (of_id is null or of_id in (flows.cash_category_id, flows.cash_account_id))
  )
  select
    entries.group_id,
    case cash_report.counted_by
      when 'category' then min(entries.category_name)
      when 'account' then min(entries.account_name)
      when 'document' then coalesce(min(entries.document_number), min(entries.category_name))
    end,
    case when cash_report.counted_by = 'document' then
      concat_ws(' · ', min(entries.category_name), min(entries.account_name), min(entries.about))
    end,
    case cash_report.counted_by
      when 'month' then date_trunc('month', min(entries.occurred_on))::date
      when 'day' then min(entries.occurred_on)
      when 'document' then min(entries.occurred_on)
    end,
    case when cash_report.counted_by = 'category' and bool_and(entries.is_business_expense) then 'expense' end,
    case when cash_report.counted_by = 'document' then min(entries.source_type::text) end,
    case cash_report.counted_by
      when 'document' then min(entries.opened_id::text)::uuid
      when 'category' then entries.group_id::uuid
      when 'account' then entries.group_id::uuid
    end,
    jsonb_build_object(
      'opening', case when cash_report.counted_by = 'account' then
        coalesce(sum(entries.amount) filter (where entries.is_earlier), 0)
      end,
      'money_in', coalesce(sum(entries.amount) filter (where entries.side = 'money_in' and not entries.is_earlier), 0),
      'money_out', coalesce(-sum(entries.amount) filter (where entries.side = 'money_out' and not entries.is_earlier), 0),
      'net', case when cash_report.counted_by <> 'account' then sum(entries.amount) end,
      'closing', case when cash_report.counted_by = 'account' then sum(entries.amount) end,
      'expenses', case when not whole_account then
        coalesce(-sum(entries.amount) filter (where entries.is_business_expense), 0)
      end,
      'without_salaries', case when hides_salaries and cash_report.counted_by <> 'account' then 1 end
    )
  from entries
  where concat_ws(' ', entries.category_name, entries.account_name, entries.document_number, entries.about)
    ilike private.search_pattern(cash_report.search)
  group by entries.group_id;
end
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  private.pieces_in_stages(uuid),
  private.production_facts(uuid),
  private.production_report(uuid, public.report_grouping, text, date, date, uuid[], uuid),
  private.wages_report(uuid, public.report_grouping, text, date, date, uuid[], uuid),
  private.cash_report(uuid, public.report_grouping, text, date, date, uuid[], uuid)
from authenticated;
