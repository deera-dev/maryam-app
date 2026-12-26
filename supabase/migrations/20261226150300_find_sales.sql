do $$
declare
  waiting_work text := pg_get_functiondef('public.my_waiting_work(uuid)'::regprocedure);
  kinds text := pg_get_functiondef('private.searchable_kinds(uuid)'::regprocedure);
begin
  execute 'create or replace view private.searchable_records as '
    || rtrim(pg_get_viewdef('private.searchable_records'::regclass), ';')
    || $records$
      union all
      select
        sales.brand_id, 'sale'::public.search_kind, sales.id, sales.document_number,
        coalesce(sales.customer_name, locations.name), locations.name,
        (
          select string_agg(distinct models.code, ' ') from public.sale_items as lines
          join public.product_items as items on items.id = lines.product_item_id
          join public.product_models as models on models.id = items.product_model_id
          where lines.sale_id = sales.id
        ),
        (sales.created_at at time zone 'Asia/Jakarta')::date,
        (case when sales.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.sales
      join public.locations on locations.id = sales.location_id
      where sales.location_id in (select private.sale_location_ids())
      union all
      select
        returned.brand_id, 'sales_return'::public.search_kind, returned.id, returned.document_number,
        coalesce(sales.customer_name, locations.name), locations.name, sales.document_number,
        (returned.created_at at time zone 'Asia/Jakarta')::date,
        (case when returned.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.sales_returns as returned
      join public.sales on sales.id = returned.sale_id
      join public.locations on locations.id = returned.location_id
      where returned.location_id in (select private.sale_location_ids())
      union all
      select
        closings.brand_id, 'cash_closing'::public.search_kind, closings.id, closings.document_number,
        locations.name, null, null,
        (closings.created_at at time zone 'Asia/Jakarta')::date,
        (case when closings.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.cash_closings as closings
      join public.locations on locations.id = closings.location_id
      where closings.location_id in (select private.sale_location_ids())
    $records$;

  execute regexp_replace(
    kinds,
    '\)\s*\$function\$\s*$',
    $kinds$  union all
    select unnest('{sale,sales_return,cash_closing}'::public.search_kind[])
    where searchable_kinds.brand_id in (select private.brand_ids_with_role('{cashier,finance}'))
  )
$function$
$kinds$
  );

  execute regexp_replace(
    waiting_work,
    '\s*\$function\$\s*$',
    $waiting$
  union all
  select 'cash_difference'::public.waiting_kind, count(*)::integer
  from public.cash_closings as closings
  where closings.brand_id = my_waiting_work.brand_id
    and closings.difference <> 0
    and closings.checked_at is null
    and closings.voided_at is null
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
  union all
  select 'unclosed_drawer'::public.waiting_kind, drawers.amount
  from private.count_unclosed_drawers(my_waiting_work.brand_id) as drawers (amount)
  where drawers.amount > 0
$function$
$waiting$
  );
end
$$;
