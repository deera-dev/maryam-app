do $$
declare
  definition text := rtrim(pg_get_viewdef('private.product_model_costs'::regclass), ';');
  whole_cost text := '(round(((spent.total)::numeric / (NULLIF(divided.pieces, 0))::numeric)))::bigint AS unit_cost';
begin
  if strpos(definition, whole_cost) = 0 or strpos(definition, 'END AS reject_loss') = 0 then
    raise exception 'The view of the costs changed';
  end if;
  definition := replace(
    definition,
    whole_cost,
    'case when missing.unpriced = 0 then round(spent.total::numeric / nullif(divided.pieces, 0))::bigint end as unit_cost'
  );
  definition := replace(
    definition, 'WHEN outcome.is_final THEN (round(', 'WHEN outcome.is_final AND missing.unpriced = 0 THEN (round('
  );
  definition := replace(definition, 'END AS reject_loss', 'END AS reject_loss, missing.unpriced');
  execute 'create or replace view private.product_model_costs as ' || definition || $missing$
    cross join lateral (
      select (
        select count(*) from public.fabric_usages as usages
        join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
        where usages.product_model_id = models.id and lots.total_price is null
      )::integer + (
        select count(*) from public.supply_usages as usages
        join public.supply_usage_lots as taken on taken.supply_usage_id = usages.id
        join public.supply_lots as lots on lots.id = taken.supply_lot_id
        where usages.product_model_id = models.id and usages.voided_at is null and lots.total_price is null
      )::integer as unpriced
    ) as missing
  $missing$;

  execute 'create or replace view private.searchable_records as '
    || rtrim(pg_get_viewdef('private.searchable_records'::regclass), ';')
    || $records$
      union all
      select
        openings.brand_id, 'fabric_opening'::public.search_kind, openings.id, openings.document_number,
        counted.names, openings.note, counted.codes, openings.purchased_on,
        (case when openings.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.purchases as openings
      cross join lateral (
        select
          string_agg(distinct concat_ws(' ', fabrics.vendor_code, fabrics.name), ', ') as names,
          string_agg(lots.code, ' ') as codes
        from public.fabric_lots as lots
        join public.fabrics on fabrics.id = lots.fabric_id
        where lots.purchase_id = openings.id
      ) as counted
      where openings.payment = 'opening' and openings.kind = 'fabric'
      union all
      select
        openings.brand_id, 'supply_opening'::public.search_kind, openings.id, openings.document_number,
        (
          select string_agg(distinct supplies.name, ', ')
          from public.supply_lots as lots
          join public.supplies on supplies.id = lots.supply_id
          where lots.purchase_id = openings.id
        ),
        openings.note, null::text, openings.purchased_on,
        (case when openings.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.purchases as openings
      where openings.payment = 'opening' and openings.kind = 'supply'
      union all
      select
        debts.brand_id, 'opening_payable'::public.search_kind, debts.id, debts.document_number,
        suppliers.name, null::text, null::text, debts.incurred_on,
        (case when debts.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.payables as debts
      join public.suppliers on suppliers.id = debts.supplier_id
      where debts.source_type is null
    $records$;
end
$$;

select private.patch_function('private.searchable_kinds(uuid)', array[
  ['  select array(
', $kinds$  select array(
    select 'fabric_opening'::public.search_kind
    where searchable_kinds.brand_id in (select private.brand_ids_with_role('{fabric_warehouse,cutting,finance}'))
    union all
    select 'supply_opening'::public.search_kind
    where searchable_kinds.brand_id in (select private.brand_ids_with_role('{finance}'))
    union all
    select 'opening_payable'::public.search_kind
    where searchable_kinds.brand_id in (select private.money_brand_ids())
    union all
$kinds$]
]);

select private.patch_function(
  'private.profit_report(uuid,public.report_grouping,text,date,date,uuid[],uuid)',
  array[[
    'costs.unit_cost is not null and costs.fabric_cost > 0 as is_costed',
    'costs.unit_cost is not null and costs.fabric_cost > 0 and costs.unpriced = 0 as is_costed'
  ]]
);

select private.patch_function(
  'private.materials_report(uuid,public.report_grouping,text,date,date,uuid[],uuid)',
  array[[
    $$      'cost', sum(facts.cost)
$$,
    $$      'cost', coalesce(sum(facts.cost), 0),
      'unpriced', count(*) filter (where facts.cost is null)
$$
  ]]
);

select private.patch_function(listed.oid, array[
  ['reject_loss bigint)', 'reject_loss bigint, unpriced integer)'],
  ['    sorted.reject_loss
  from sorted', '    sorted.reject_loss, sorted.unpriced
  from sorted']
], returns_more => true)
from pg_proc as listed where listed.oid::regproc = 'public.list_product_costs'::regproc;

select private.patch_function('public.get_product_costs(uuid)', array[
  [
    'reject_loss bigint, finishing_tasks jsonb',
    'reject_loss bigint, unpriced integer, finishing_tasks jsonb'
  ],
  ['costs.unit_cost, costs.reject_loss,', 'costs.unit_cost, costs.reject_loss, costs.unpriced,']
], returns_more => true);

create or replace function private.supply_usage_cost(supply_usage_id uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select case when bool_and(lots.total_price is not null) then
    sum(round(taken.quantity * lots.total_price / lots.quantity))::bigint
  end
  from public.supply_usage_lots as taken
  join public.supply_lots as lots on lots.id = taken.supply_lot_id
  where taken.supply_usage_id = supply_usage_cost.supply_usage_id
$$;

grant execute on function
  public.get_product_costs(uuid),
  public.list_product_costs(
    uuid, text, public.cost_status[], boolean, date, date, public.cost_sort, uuid, integer
  )
to authenticated;

drop function private.patch_function(regprocedure, text[], boolean);

update private.history_tables as tables set place = 'detail', parts = '{money}' where tables.table_name = 'payables';
