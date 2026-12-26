do $$
begin
  execute 'create or replace view private.cash_source_names with (security_invoker = true) as '
    || rtrim(pg_get_viewdef('private.cash_source_names'::regclass), ';')
    || $names$
      union all
      select 'sale'::public.money_source, sales.id, sales.id, concat_ws(' · ', locations.name, sales.customer_name)
      from public.sales
      join public.locations on locations.id = sales.location_id
      union all
      select
        'sales_return'::public.money_source, returned.id, returned.id,
        concat_ws(' · ', locations.name, sales.document_number)
      from public.sales_returns as returned
      join public.sales on sales.id = returned.sale_id
      join public.locations on locations.id = returned.location_id
      union all
      select
        'cash_closing'::public.money_source, closings.id, closings.id, concat_ws(' · ', locations.name, closings.note)
      from public.cash_closings as closings
      join public.locations on locations.id = closings.location_id
    $names$;
end
$$;
