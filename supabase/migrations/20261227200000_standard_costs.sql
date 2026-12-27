create table public.standard_costs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (name = trim(name) and length(name) between 1 and 60),
  starts_on date not null,
  quantity numeric(12, 4) not null check (quantity >= 0),
  unit_price bigint not null check (unit_price between 0 and 100000000),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id()
);

create unique index standard_costs_name_key on public.standard_costs (brand_id, lower(name), starts_on);
create index standard_costs_created_by_idx on public.standard_costs (created_by);

alter table public.standard_costs enable row level security;
grant select (id, brand_id, name, starts_on, created_at, created_by) on public.standard_costs to authenticated;
create policy "managers read standard costs of their brands" on public.standard_costs for select to authenticated
using (brand_id in (select private.managed_brand_ids()));
create trigger write_audit_log after insert or update or delete on public.standard_costs
for each row execute function private.write_audit_log();

insert into private.secret_columns (table_name, column_name, permission) values
  ('standard_costs', 'quantity', 'view_cost'), ('standard_costs', 'unit_price', 'view_cost');
insert into private.history_tables (table_name, place, parts) values ('standard_costs', 'main', '{settings,products}');
insert into private.draft_forms (form_name, roles, secret_fields) values ('standard_costs', '{}', '{"rows": "view_cost"}');

do $$
begin
  execute 'create or replace view private.record_names as '
    || rtrim(pg_get_viewdef('private.record_names'::regclass), ';')
    || $names$
      union all
      select standards.id, standards.name from public.standard_costs as standards
    $names$;
end
$$;

create function private.standard_costs_on(brand_id uuid, day date) returns table (
  name text, quantity numeric, unit_price bigint, sort_order integer
)
language sql stable set search_path = ''
as $$
  select latest.name, latest.quantity, latest.unit_price, latest.sort_order
  from (
    select distinct on (lower(standards.name)) standards.*
    from public.standard_costs as standards
    where standards.brand_id = standard_costs_on.brand_id and standards.starts_on <= standard_costs_on.day
    order by lower(standards.name), standards.starts_on desc
  ) as latest
  where latest.unit_price > 0
$$;

create function private.save_standard_costs(brand_id uuid, lines jsonb, starts_on date) returns void
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
begin
  delete from public.standard_costs as standards
  where standards.brand_id = save_standard_costs.brand_id
    and standards.starts_on >= save_standard_costs.starts_on
    and (standards.starts_on > save_standard_costs.starts_on or not exists (
      select from jsonb_to_recordset(save_standard_costs.lines) as typed (name text)
      where lower(trim(typed.name)) = lower(standards.name)
    ));

  insert into public.standard_costs as standards (brand_id, name, starts_on, quantity, unit_price, sort_order)
  select
    save_standard_costs.brand_id, trim(line.name), save_standard_costs.starts_on, coalesce(line.quantity, 0),
    line.unit_price, entry.place::integer
  from jsonb_array_elements(save_standard_costs.lines) with ordinality as entry (typed, place)
  cross join lateral jsonb_to_record(entry.typed) as line (name text, quantity numeric, unit_price bigint)
  where not exists (
    select from private.standard_costs_on(save_standard_costs.brand_id, save_standard_costs.starts_on - 1) as earlier
    where earlier.name = trim(line.name) and earlier.quantity = coalesce(line.quantity, 0)
      and earlier.unit_price = line.unit_price and earlier.sort_order = entry.place
  )
  union all
  select
    save_standard_costs.brand_id, earlier.name, save_standard_costs.starts_on, 0, 0, earlier.sort_order
  from private.standard_costs_on(save_standard_costs.brand_id, save_standard_costs.starts_on - 1) as earlier
  where not exists (
    select from jsonb_to_recordset(save_standard_costs.lines) as typed (name text)
    where lower(trim(typed.name)) = lower(earlier.name)
  )
  on conflict (brand_id, lower(name), starts_on) do update set
    name = excluded.name,
    quantity = excluded.quantity,
    unit_price = excluded.unit_price,
    sort_order = excluded.sort_order
  where (standards.name, standards.quantity, standards.unit_price, standards.sort_order)
    is distinct from (excluded.name, excluded.quantity, excluded.unit_price, excluded.sort_order);
end
$$;
