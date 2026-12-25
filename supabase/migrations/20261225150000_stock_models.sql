create function public.list_stock_models(
  brand_id uuid,
  search text default '',
  in_stock_at uuid default null,
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  period_label text,
  main_fabric_name text,
  cut_on date,
  quantity integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_stock_models.search);
begin
  perform private.require_brand(list_stock_models.brand_id, '{distribution,cashier,finishing,finance}');

  return query
  with held as (
    select items.product_model_id, sum(balances.quantity)::integer as quantity
    from private.stock_balances as balances
    join public.product_items as items on items.id = balances.product_item_id
    where balances.brand_id = list_stock_models.brand_id
      and (in_stock_at is null or balances.location_id = in_stock_at)
    group by items.product_model_id
  )
  select
    models.id,
    models.code,
    private.period_label(models.id),
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = models.main_fabric_id),
    models.cut_on,
    coalesce(held.quantity, 0)
  from public.product_models as models
  left join held on held.product_model_id = models.id
  where models.brand_id = list_stock_models.brand_id
    and models.voided_at is null
    and (models.archived_at is null or held.quantity > 0)
    and models.code ilike pattern
    and (in_stock_at is null or held.quantity > 0)
    and (
      after_id is null
      or (models.cut_on, models.created_at, models.id) < (
        select last_seen.cut_on, last_seen.created_at, last_seen.id
        from public.product_models as last_seen where last_seen.id = after_id
      )
    )
  order by models.cut_on desc, models.created_at desc, models.id desc
  limit least(greatest(page_size, 1), 100);
end
$$;

grant execute on function public.list_stock_models(uuid, text, uuid, uuid, integer) to authenticated;
