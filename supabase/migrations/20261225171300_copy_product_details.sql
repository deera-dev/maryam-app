create function public.copy_product_details(product_model_id uuid, from_product_model_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models;
  source public.product_models;
  copied_photos integer := 0;
  copied_prices integer := 0;
begin
  select * into model from public.product_models
  where product_models.id = copy_product_details.product_model_id
  for no key update;
  select * into source from public.product_models
  where product_models.id = from_product_model_id and product_models.brand_id = model.brand_id;

  if source.id is null then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;

  if model.brand_id in (select private.brand_ids_with_role('{distribution}')) then
    update public.product_models as current_model set photo_path = source.photo_path
    where current_model.id = model.id and model.photo_path is null and source.photo_path is not null;
    get diagnostics copied_photos = row_count;
  elsif not private.holds_permission(model.brand_id, 'edit_price') then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  if private.holds_permission(model.brand_id, 'edit_price') then
    perform private.require_permission(model.brand_id, 'edit_price');
    insert into public.product_prices as current_price (brand_id, product_model_id, size_id, price)
    select model.brand_id, model.id, known.size_id, known.price
    from public.product_prices as known
    where known.product_model_id = source.id
      and known.price is not null
      and known.size_id::text in (select size ->> 'id' from jsonb_array_elements(private.product_prices(model.id)) as size)
    on conflict on constraint product_prices_product_model_id_size_id_key do update set price = excluded.price
    where current_price.price is null;
    get diagnostics copied_prices = row_count;
  end if;

  if copied_photos + copied_prices = 0 then
    raise exception 'There is nothing to copy' using errcode = 'PD002';
  end if;
end
$$;

grant execute on function public.copy_product_details(uuid, uuid) to authenticated;
