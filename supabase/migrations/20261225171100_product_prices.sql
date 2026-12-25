create or replace function private.write_audit_log() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  old_row jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  new_row jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  current_row jsonb := coalesce(new_row, old_row);
  before_data jsonb := old_row;
  after_data jsonb := new_row;
  entry_brand_id uuid;
  entry_company_id uuid;
  used_permission_id uuid := nullif(current_setting('app.permission_id', true), '')::uuid;
begin
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(key, old_row -> key), jsonb_object_agg(key, new_row -> key)
    into before_data, after_data
    from jsonb_object_keys(new_row) as key
    where old_row -> key is distinct from new_row -> key;

    if after_data is null then
      return null;
    end if;

    if tg_nargs > 1 then
      before_data := before_data || jsonb_build_object(tg_argv[1], old_row -> tg_argv[1]);
      after_data := after_data || jsonb_build_object(tg_argv[1], new_row -> tg_argv[1]);
    end if;
  end if;

  entry_brand_id := case
    when tg_table_name = 'brands' then current_row ->> 'id'
    else current_row ->> 'brand_id'
  end::uuid;

  entry_company_id := coalesce(
    case when tg_table_name = 'companies' then current_row ->> 'id' else current_row ->> 'company_id' end::uuid,
    (select brands.company_id from public.brands where brands.id = entry_brand_id)
  );

  insert into public.audit_log (
    company_id,
    brand_id,
    table_name,
    record_id,
    parent_id,
    document_number,
    action,
    before_data,
    after_data,
    staff_id,
    device,
    app_version,
    reason,
    permission_id,
    permission_granted_by
  ) values (
    entry_company_id,
    entry_brand_id,
    tg_table_name,
    coalesce(current_row ->> 'id', current_row ->> 'staff_id', current_row ->> 'brand_id')::uuid,
    case when tg_nargs > 0 then (current_row ->> tg_argv[0])::uuid end,
    current_row ->> 'document_number',
    private.audit_action_for(tg_op, tg_table_name, old_row, new_row),
    before_data,
    after_data,
    private.current_staff_id(),
    private.request_header('x-device'),
    private.request_header('x-app-version'),
    nullif(current_setting('app.reason', true), ''),
    used_permission_id,
    (select granted_by from public.staff_permissions where id = used_permission_id)
  );

  return null;
end
$$;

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
for each row execute function private.write_audit_log('product_model_id', 'size_id');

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
