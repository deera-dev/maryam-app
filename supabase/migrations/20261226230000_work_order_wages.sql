create table public.work_order_wages (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  work_order_id uuid not null unique,
  level public.wage_level not null,
  own_wage bigint check (own_wage between 1 and 10000000),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (work_order_id, brand_id) references public.work_orders (id, brand_id)
);

create index work_order_wages_brand_id_idx on public.work_order_wages (brand_id);
create index work_order_wages_created_by_idx on public.work_order_wages (created_by);

alter table public.work_order_wages enable row level security;
grant select on public.work_order_wages to authenticated;
create policy "sewing staff read work order wages of their brands" on public.work_order_wages for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));

create trigger write_audit_log after insert or update or delete on public.work_order_wages
for each row execute function private.write_audit_log('work_order_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('work_order_wages', 'own_wage', 'view_salary');
insert into private.history_tables (table_name, place, parts) values
  ('work_order_wages', 'main', '{sewing}');
insert into private.history_parents (child_table, parent_table, roles) values
  ('work_order_wages', 'work_orders', '{sewing,finance}');

create function private.take_ordered_wage() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.product_model_wages (brand_id, product_model_id, level, own_wage)
  select new.brand_id, new.id, ordered.level, ordered.own_wage
  from public.work_order_wages as ordered
  where ordered.work_order_id = new.work_order_id
  on conflict do nothing;
  return null;
end
$$;

create trigger take_ordered_wage after insert on public.product_models
for each row when (new.work_order_id is not null) execute function private.take_ordered_wage();

revoke execute on all functions in schema private from public, anon;
