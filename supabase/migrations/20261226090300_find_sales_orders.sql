create or replace view private.searchable_records as
  select
    models.brand_id,
    'product'::public.search_kind as kind,
    models.id,
    null::text as code,
    models.code as title,
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = models.main_fabric_id) as detail,
    (
      select string_agg(distinct items.plain_color_name, ' ') from private.product_item_names as items
      where items.product_model_id = models.id
    ) as extra,
    models.cut_on as happened_on,
    (case
      when models.voided_at is not null then 'voided'
      when models.archived_at is not null then 'archived'
      else 'in_use'
    end)::public.search_state as state
  from public.product_models as models
  union all
  select
    models.brand_id, 'model_to_sew', models.id, null, models.code, null, null, models.cut_on, 'in_use'
  from public.product_models as models
  where models.voided_at is null
    and models.archived_at is null
    and exists (select from public.cutting_results as results where results.product_model_id = models.id)
  union all
  select
    cards.brand_id, 'sewing_card', cards.id, cards.number, concat_ws(' · ', models.code, sizes.name),
    coalesce(workers.name, workshops.name), coalesce(workers.code, workshops.code), cards.taken_on,
    (case when cards.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.sewing_cards as cards
  join public.product_models as models on models.id = cards.product_model_id
  join public.sizes on sizes.id = cards.size_id
  left join public.workers on workers.id = cards.worker_id
  left join public.sewing_workshops as workshops on workshops.id = cards.sewing_workshop_id
  union all
  select
    workers.brand_id, 'worker', workers.id, workers.code, workers.name, null, null, null,
    (case when workers.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.workers
  union all
  select
    workers.brand_id, 'cash_advance', workers.id, workers.code, workers.name, null, null, null,
    (case when workers.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.workers
  where exists (select from public.cash_advance_movements as movements where movements.worker_id = workers.id)
  union all
  select
    slips.brand_id, 'wage_payment', slips.id, slips.document_number, workers.name, null, workers.code, slips.pays_on,
    (case when slips.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.wage_payments as slips
  join public.workers on workers.id = slips.worker_id
  union all
  select
    fabrics.brand_id, 'fabric', fabrics.id, fabrics.short_code, concat_ws(' ', fabrics.vendor_code, fabrics.name),
    suppliers.name,
    (
      select string_agg(concat_ws(' ', fabrics.vendor_code || ' / ' || colorways.code, colors.name), ' ')
      from public.fabric_colorways as colorways
      join public.colors on colors.id = colorways.color_id
      where colorways.fabric_id = fabrics.id
    ),
    null,
    (case when fabrics.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.fabrics
  join public.suppliers on suppliers.id = fabrics.supplier_id
  union all
  select
    purchases.brand_id, 'fabric_purchase', purchases.id, purchases.document_number, suppliers.name, bought.names, bought.codes,
    purchases.purchased_on,
    (case when purchases.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.purchases
  join public.suppliers on suppliers.id = purchases.supplier_id
  cross join lateral (
    select
      string_agg(distinct concat_ws(' ', fabrics.vendor_code, fabrics.name), ', ') as names,
      string_agg(lots.code, ' ') as codes
    from public.fabric_lots as lots
    join public.fabrics on fabrics.id = lots.fabric_id
    where lots.purchase_id = purchases.id
  ) as bought
  where purchases.kind = 'fabric'
  union all
  select
    supplies.brand_id, 'supply', supplies.id, supplies.code, supplies.name, supply_types.name, null, null,
    (case when supplies.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.supplies
  join public.supply_types on supply_types.id = supplies.supply_type_id
  union all
  select
    purchases.brand_id, 'supply_purchase', purchases.id, purchases.document_number, suppliers.name,
    (
      select string_agg(distinct supplies.name, ', ') from public.supply_lots as lots
      join public.supplies on supplies.id = lots.supply_id
      where lots.purchase_id = purchases.id
    ),
    null, purchases.purchased_on,
    (case when purchases.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.purchases
  join public.suppliers on suppliers.id = purchases.supplier_id
  where purchases.kind = 'supply'
  union all
  select
    suppliers.brand_id, 'supplier', suppliers.id, null, suppliers.name, null, null, null,
    (case when suppliers.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.suppliers
  union all
  select
    notes.brand_id, 'delivery_note', notes.id, notes.document_number, destinations.name, origins.name,
    (
      select string_agg(distinct models.code, ' ') from public.delivery_note_items as lines
      join public.product_items as items on items.id = lines.product_item_id
      join public.product_models as models on models.id = items.product_model_id
      where lines.delivery_note_id = notes.id
    ),
    (notes.created_at at time zone 'Asia/Jakarta')::date,
    (case when notes.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.delivery_notes as notes
  join public.locations as origins on origins.id = notes.from_location_id
  join public.locations as destinations on destinations.id = notes.to_location_id
  union all
  select
    counts.brand_id, 'stock_count', counts.id, counts.document_number, locations.name, null, null,
    (counts.created_at at time zone 'Asia/Jakarta')::date,
    (case when counts.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.stock_counts as counts
  join public.locations on locations.id = counts.location_id
  union all
  select
    openings.brand_id, 'stock_opening', openings.id, null, models.code, locations.name, null,
    (openings.created_at at time zone 'Asia/Jakarta')::date,
    (case when openings.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.stock_openings as openings
  join public.product_models as models on models.id = openings.product_model_id
  join public.locations on locations.id = openings.location_id
  union all
  select
    brands.id, 'staff', staff.id, staff.username, coalesce(staff.full_name, staff.username), null, null, null,
    (case when staff.status = 'closed' then 'closed' else 'in_use' end)::public.search_state
  from public.staff
  join public.brands on brands.company_id = staff.company_id
  where staff.id in (select private.visible_staff_ids())
  union all
  select
    workshops.brand_id, 'sewing_workshop', workshops.id, workshops.code, workshops.name, null, null, null,
    (case when workshops.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.sewing_workshops as workshops
  union all
  select
    cutters.brand_id, 'cutter', cutters.id, cutters.initials, cutters.name, null, null, null,
    (case when cutters.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.cutters
  union all
  select
    locations.brand_id, 'location', locations.id, null, locations.name, locations.address, null, null,
    (case when locations.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.locations
  union all
  select
    sizes.brand_id, 'size', sizes.id, null, sizes.name, null, null, null,
    (case when sizes.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.sizes
  union all
  select
    accounts.brand_id, 'cash_account', accounts.id, null, accounts.name, null, null, null,
    (case when accounts.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.cash_accounts as accounts
  union all
  select
    reasons.brand_id, 'reject_reason', reasons.id, null, reasons.name, null, null, null,
    (case when reasons.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.reject_reasons as reasons
  union all
  select
    types.brand_id, 'fabric_type', types.id, null, types.name, null, null, null,
    (case when types.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.fabric_types as types
  union all
  select
    colors.brand_id, 'color', colors.id, null, colors.name, null, null, null,
    (case when colors.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.colors
  union all
  select
    types.brand_id, 'supply_type', types.id, null, types.name, null, null, null,
    (case when types.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.supply_types as types
  union all
  select
    orders.brand_id, 'work_order', orders.id, null, orders.code,
    concat_ws(' · ', orders.main_fabric_name, orders.cutter_name), orders.pattern_code, orders.ordered_on,
    (case when orders.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from private.work_order_details as orders
  union all
  select
    orders.brand_id, 'sales_order', orders.id, orders.document_number, orders.customer_name, orders.region,
    concat_ws(' ', orders.delivery_number, orders.tracking_number, (
      select string_agg(distinct models.code, ' ') from public.sales_order_items as lines
      join public.product_items as items on items.id = lines.product_item_id
      join public.product_models as models on models.id = items.product_model_id
      where lines.sales_order_id = orders.id
    )),
    orders.ordered_on,
    (case when orders.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.sales_orders as orders
  union all
  select
    resellers.brand_id, 'reseller', resellers.id, null, resellers.name, resellers.region, null, null,
    (case when resellers.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.resellers;

create or replace function private.searchable_kinds(brand_id uuid) returns public.search_kind[]
language sql stable security definer set search_path = ''
as $$
  select array(
    select opened.kind
    from (values
      ('{cutting,fabric_warehouse,distribution,cashier,finishing,finance}'::public.staff_role[], '{product}'::public.search_kind[]),
      ('{cutting,fabric_warehouse,sewing}', '{work_order}'),
      ('{sewing,finance}', '{model_to_sew,sewing_card,worker,cash_advance,wage_payment}'),
      ('{fabric_warehouse,cutting,finance}', '{fabric,fabric_purchase}'),
      ('{finance}', '{supply,supply_purchase}'),
      ('{fabric_warehouse,finance}', '{supplier}'),
      ('{distribution,cashier,finishing,finance}', '{delivery_note,stock_count,stock_opening}'),
      ('{distribution,finance}', '{sales_order,reseller}'),
      ('{fabric_warehouse}', '{color}'),
      (
        '{}',
        '{staff,sewing_workshop,cutter,location,size,cash_account,reject_reason,fabric_type,supply_type}'
      )
    ) as access (roles, kinds)
    cross join unnest(access.kinds) as opened (kind)
    where searchable_kinds.brand_id in (select private.brand_ids_with_role(access.roles))
  )
$$;

create or replace function public.my_waiting_work(brand_id uuid) returns table (
  kind public.waiting_kind,
  amount integer
)
language sql stable set search_path = ''
as $$
  select 'staff_approval'::public.waiting_kind, count(*)::integer
  from public.staff
  where staff.status = 'pending'
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
  union all
  select 'incoming_delivery'::public.waiting_kind, count(*)::integer
  from public.delivery_notes as notes
  where notes.brand_id = my_waiting_work.brand_id
    and notes.received_at is null
    and notes.voided_at is null
    and private.awaits_deliveries(notes.brand_id, notes.to_location_id)
  having count(*) > 0
  union all
  select 'delivery_difference'::public.waiting_kind, count(distinct lines.delivery_note_id)::integer
  from public.delivery_note_items as lines
  where lines.brand_id = my_waiting_work.brand_id
    and lines.received_quantity <> lines.sent_quantity
    and lines.settlement is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
  union all
  select 'stock_count'::public.waiting_kind, count(*)::integer
  from public.stock_counts as counts
  where counts.brand_id = my_waiting_work.brand_id
    and counts.finished_at is null
    and counts.voided_at is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
  union all
  select 'deduction'::public.waiting_kind, count(*)::integer
  from public.deduction_proposals as proposals
  where proposals.brand_id = my_waiting_work.brand_id
    and proposals.decision = 'pending'
    and proposals.voided_at is null
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
  union all
  select 'unpaid_wage'::public.waiting_kind, late.amount
  from (
    select private.count_late_wages(my_waiting_work.brand_id) as amount
    where my_waiting_work.brand_id in (select private.brand_ids_with_role('{sewing}'))
  ) as late
  where late.amount > 0
  union all
  select 'password_request'::public.waiting_kind, count(*)::integer
  from private.answerable_password_requests(my_waiting_work.brand_id, '{waiting}')
  having count(*) > 0
  union all
  select 'uncut_work_order'::public.waiting_kind, count(*)::integer
  from public.work_orders as orders
  where orders.brand_id = my_waiting_work.brand_id
    and orders.voided_at is null
    and not exists (
      select from public.product_models as models
      where models.work_order_id = orders.id and models.voided_at is null
    )
    and orders.ordered_on <= (now() at time zone 'Asia/Jakarta')::date
    and my_waiting_work.brand_id in (select private.brand_ids_with_role('{cutting,fabric_warehouse}'))
  having count(*) > 0
  union all
  select 'unsent_order'::public.waiting_kind, count(*)::integer
  from public.sales_orders as orders
  where orders.brand_id = my_waiting_work.brand_id
    and orders.sent_at is null
    and orders.voided_at is null
    and my_waiting_work.brand_id in (select private.brand_ids_with_role('{distribution}'))
  having count(*) > 0
$$;

revoke execute on all functions in schema private from public, anon;
