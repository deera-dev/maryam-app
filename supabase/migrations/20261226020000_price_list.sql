insert into private.draft_forms (form_name, roles) values
  ('price_list', '{cutting,fabric_warehouse,distribution,cashier,finishing,finance}');

create function public.can_edit_prices(brand_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select can_edit_prices.brand_id in (select private.accessible_brand_ids())
    and private.holds_permission(can_edit_prices.brand_id, 'edit_price')
$$;

create function public.get_price_list(brand_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.can_edit_prices(get_price_list.brand_id) then
    raise exception 'Only those who may edit prices see the price list' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'sizes', coalesce((
      select jsonb_agg(jsonb_build_object('id', sizes.id, 'name', sizes.name) order by sizes.sort_order, sizes.name)
      from public.sizes
      where sizes.brand_id = get_price_list.brand_id
    ), '[]'),
    'models', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', models.id,
          'code', models.code,
          'period_label', private.period_label(models.id),
          'fabric_name', fabrics.name,
          'sizes', private.product_prices(models.id)
        )
        order by models.cut_on desc, models.code
      )
      from public.product_models as models
      join public.fabrics on fabrics.id = models.main_fabric_id
      where models.brand_id = get_price_list.brand_id and models.voided_at is null and models.archived_at is null
    ), '[]')
  );
end
$$;

create function public.save_price_list(
  brand_id uuid,
  prices jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_brand(
    save_price_list.brand_id, '{cutting,fabric_warehouse,distribution,cashier,finishing,finance}'
  );
  perform private.require_permission(save_price_list.brand_id, 'edit_price');

  perform from public.product_models as models
  where models.brand_id = save_price_list.brand_id
    and models.id in (
      select entered.product_model_id
      from jsonb_to_recordset(save_price_list.prices) as entered (product_model_id uuid)
    )
  order by models.id
  for no key update;

  if exists (
    select from jsonb_to_recordset(save_price_list.prices) as entered (product_model_id uuid)
    where not exists (
      select from public.product_models as models
      where models.id = entered.product_model_id and models.brand_id = save_price_list.brand_id
    )
  ) then
    raise exception 'This code belongs to another brand' using errcode = '42501';
  end if;
  if exists (
    select from public.product_models as models
    where models.voided_at is not null and models.id in (
      select entered.product_model_id
      from jsonb_to_recordset(save_price_list.prices) as entered (product_model_id uuid)
    )
  ) then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;
  if not exists (
    select from jsonb_to_recordset(save_price_list.prices) as entered (price bigint)
    where entered.price > 0
  ) or exists (
    select from jsonb_to_recordset(save_price_list.prices) as entered (price bigint)
    where entered.price is null
  ) then
    raise exception 'A price list only holds prices' using errcode = '23514';
  end if;

  insert into public.product_prices as current_price (brand_id, product_model_id, size_id, price)
  select save_price_list.brand_id, entered.product_model_id, entered.size_id, entered.price
  from jsonb_to_recordset(save_price_list.prices) as entered (product_model_id uuid, size_id uuid, price bigint)
  on conflict (product_model_id, size_id) do update set price = excluded.price
  where current_price.price is distinct from excluded.price;

  perform private.finish_draft(save_price_list.draft_id, save_price_list.editing_key);
end
$$;

grant execute on function
  public.can_edit_prices(uuid),
  public.get_price_list(uuid),
  public.save_price_list(uuid, jsonb, uuid, uuid)
to authenticated;
