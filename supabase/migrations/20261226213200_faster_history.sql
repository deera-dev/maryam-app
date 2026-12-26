create or replace function private.names_of(ids uuid[]) returns jsonb
language plpgsql stable security definer set search_path = '' set plan_cache_mode = force_generic_plan
as $$
begin
  return (
    select coalesce(jsonb_object_agg(named.id, named.name) filter (where named.name <> ''), '{}')
    from (
      select records.id, records.name from private.record_names as records
      where records.id = any (ids)
      union all
      select sold.id, records.name
      from public.sale_items as sold
      join private.record_names as records on records.id = sold.product_item_id
      where sold.id = any (ids)
      union all
      select ordered.id, records.name
      from public.sales_order_items as ordered
      join private.record_names as records on records.id = ordered.product_item_id
      where ordered.id = any (ids)
      union all
      select cut.id, records.name
      from public.cutting_results as cut
      join private.record_names as records on records.id = cut.fabric_colorway_id
      where cut.id = any (ids)
    ) as named
  );
end
$$;
