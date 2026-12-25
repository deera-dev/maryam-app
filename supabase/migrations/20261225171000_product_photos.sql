alter table public.product_models add column photo_path text
check (photo_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}$');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', false, 1048576, '{image/jpeg}');

create function private.may_add_product_photo(file_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.product_models as models
    where models.id = case
        when file_name ~ '^([0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/){3}(large|small)\.jpg$'
        then split_part(file_name, '/', 2)::uuid
      end
      and models.brand_id::text = split_part(file_name, '/', 1)
      and models.voided_at is null
      and models.brand_id in (select private.brand_ids_with_role('{distribution}'))
  )
$$;

create policy "staff read product photos of their brands" on storage.objects for select to authenticated
using (
  bucket_id = 'product-photos'
  and split_part(name, '/', 1) in (select brand_id::text from private.accessible_brand_ids() as brand_id)
);
create policy "stock staff add product photos of their brands" on storage.objects for insert to authenticated
with check (bucket_id = 'product-photos' and (select private.may_add_product_photo(name)));

create function public.set_product_photo(product_model_id uuid, photo_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models;
  path text;
begin
  select * into model from public.product_models
  where product_models.id = set_product_photo.product_model_id
  for no key update;

  perform private.require_brand(model.brand_id, '{distribution}');
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;

  if set_product_photo.photo_id is not null then
    path := concat_ws('/', model.brand_id, model.id, set_product_photo.photo_id);
    if (
      select count(*) from storage.objects
      where objects.bucket_id = 'product-photos' and objects.name in (path || '/large.jpg', path || '/small.jpg')
    ) <> 2 then
      raise exception 'The photo was not stored completely' using errcode = 'PD001';
    end if;
  end if;

  update public.product_models as current_model set photo_path = path where current_model.id = model.id;
end
$$;

revoke execute on function private.may_add_product_photo(text) from public, anon;
grant execute on function private.may_add_product_photo(text) to authenticated;
grant execute on function public.set_product_photo(uuid, uuid) to authenticated;
