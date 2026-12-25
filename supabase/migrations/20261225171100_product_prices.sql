create table public.product_prices (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null,
  size_id uuid not null,
  price bigint check (price > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (product_model_id, size_id),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  foreign key (size_id, brand_id) references public.sizes (id, brand_id)
);

create index product_prices_brand_id_idx on public.product_prices (brand_id);
create index product_prices_product_model_id_idx on public.product_prices (product_model_id, brand_id);
create index product_prices_size_id_idx on public.product_prices (size_id, brand_id);
create index product_prices_created_by_idx on public.product_prices (created_by);

alter table public.product_prices enable row level security;
grant select on public.product_prices to authenticated;

create policy "staff read product prices of their brands" on public.product_prices for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));

create trigger write_audit_log after insert or update or delete on public.product_prices
for each row execute function private.write_audit_log('product_model_id');

insert into private.draft_forms (form_name, roles) values
  ('product_prices', '{cutting,fabric_warehouse,distribution,cashier,finishing,finance}');

create function public.save_product_prices(
  product_model_id uuid,
  prices jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  model public.product_models;
begin
  select * into model from public.product_models
  where product_models.id = save_product_prices.product_model_id
  for no key update;

  perform private.require_brand(model.brand_id, '{cutting,fabric_warehouse,distribution,cashier,finishing,finance}');
  perform private.require_permission(model.brand_id, 'edit_price');
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;

  insert into public.product_prices as current_price (brand_id, product_model_id, size_id, price)
  select model.brand_id, model.id, entered.size_id, entered.price
  from jsonb_to_recordset(save_product_prices.prices) as entered (size_id uuid, price bigint)
  where entered.price is not null or exists (
    select from public.product_prices as known
    where known.product_model_id = model.id and known.size_id = entered.size_id
  )
  on conflict (product_model_id, size_id) do update set price = excluded.price
  where current_price.price is distinct from excluded.price;

  perform private.finish_draft(save_product_prices.draft_id, save_product_prices.editing_key);
end
$$;

grant execute on function public.save_product_prices(uuid, jsonb, uuid, uuid) to authenticated;
