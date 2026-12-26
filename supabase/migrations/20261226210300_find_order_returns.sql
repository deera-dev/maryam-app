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
        returned.brand_id, 'order_return'::public.search_kind, returned.id, returned.document_number,
        orders.customer_name, orders.region, orders.document_number,
        (returned.created_at at time zone 'Asia/Jakarta')::date,
        (case when returned.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.order_returns as returned
      join public.sales_orders as orders on orders.id = returned.sales_order_id
    $records$;

  execute 'create or replace view private.cash_source_names with (security_invoker = true) as '
    || rtrim(pg_get_viewdef('private.cash_source_names'::regclass), ';')
    || $names$
      union all
      select
        'order_refund'::public.money_source, payments.id, orders.id,
        concat_ws(' · ', orders.document_number, orders.customer_name)
      from public.sales_order_payments as payments
      join public.sales_orders as orders on orders.id = payments.sales_order_id
      where payments.amount < 0
    $names$;

  execute regexp_replace(
    kinds,
    '\)\s*\$function\$\s*$',
    $kinds$  union all
    select 'order_return'::public.search_kind
    where searchable_kinds.brand_id in (select private.brand_ids_with_role('{distribution,finance}'))
  )
$function$
$kinds$
  );

  execute regexp_replace(
    waiting_work,
    '\s*\$function\$\s*$',
    $waiting$
  union all
  select 'over_limit_order'::public.waiting_kind, orders.amount
  from private.count_over_limit_orders(my_waiting_work.brand_id) as orders (amount)
  where orders.amount > 0
$function$
$waiting$
  );
end
$$;
