drop policy "managers give roles in their brands" on public.staff_brand_roles;
create policy "managers give roles in their brands" on public.staff_brand_roles for insert to authenticated
with check (
  brand_id in (select private.owned_brand_ids()) and staff_id in (select private.visible_staff_ids())
  or brand_id in (select private.managed_brand_ids())
    and staff_id in (select private.approved_staff_ids())
    and staff_id <> (select private.current_staff_id())
);

drop policy "managers remove roles in their brands" on public.staff_brand_roles;
create policy "managers remove roles in their brands" on public.staff_brand_roles for delete to authenticated
using (
  brand_id in (select private.owned_brand_ids())
  or brand_id in (select private.managed_brand_ids()) and staff_id <> (select private.current_staff_id())
);

create table private.history_parents (
  child_table text not null,
  parent_table text not null,
  roles public.staff_role[],
  primary key (child_table, parent_table)
);

alter table private.history_parents enable row level security;

insert into private.history_parents (child_table, parent_table, roles) values
  ('brand_settings', 'brands', null),
  ('document_prefixes', 'brands', null),
  ('company_owners', 'staff', null),
  ('company_developers', 'staff', null),
  ('staff_brand_roles', 'staff', null),
  ('staff_permissions', 'staff', null),
  ('staff_locations', 'staff', null),
  ('password_requests', 'staff', null),
  ('store_accounts', 'locations', null),
  ('fabric_colorways', 'fabrics', null),
  ('fabric_lots', 'purchases', null),
  ('supply_lots', 'purchases', null),
  ('payable_payment_items', 'payable_payments', null),
  ('work_order_sizes', 'work_orders', null),
  ('work_order_combinations', 'work_orders', null),
  ('cutting_results', 'product_models', null),
  ('product_prices', 'product_models', null),
  ('fabric_usages', 'product_models', '{fabric_warehouse,cutting,finance}'),
  ('supply_usages', 'product_models', '{finance}'),
  ('supply_usage_lots', 'supply_usages', null),
  ('product_model_wages', 'product_models', '{sewing,finance}'),
  ('product_model_costs', 'product_models', '{}'),
  ('finishing_work_logs', 'product_models', '{finishing,sewing,finance}'),
  ('finishing_rates', 'finishing_tasks', '{finishing,sewing,finance}'),
  ('finishing_defects', 'product_items', '{finishing,sewing,finance}'),
  ('finishing_batch_items', 'finishing_batches', null),
  ('sewing_card_items', 'sewing_cards', null),
  ('inspections', 'sewing_cards', null),
  ('inspection_items', 'inspections', null),
  ('wage_rates', 'sewing_workshops', null),
  ('worker_payment_accounts', 'workers', null),
  ('deduction_proposals', 'workers', null),
  ('wage_payments', 'workers', null),
  ('pay_adjustments', 'workers', null),
  ('planned_repayments', 'workers', null),
  ('cash_advance_movements', 'workers', null),
  ('cash_advance_movements', 'staff_salaries', null),
  ('salary_components', 'staff_salaries', null),
  ('salary_payments', 'staff_salaries', null),
  ('salary_adjustments', 'staff_salaries', null),
  ('stock_count_items', 'stock_counts', null),
  ('stock_movements', 'stock_counts', null),
  ('stock_movements', 'stock_openings', null),
  ('delivery_note_items', 'delivery_notes', null),
  ('stock_movements', 'delivery_notes', null),
  ('stock_movements', 'finishing_batches', null),
  ('sales_order_items', 'sales_orders', null),
  ('sales_order_payments', 'sales_orders', null),
  ('stock_movements', 'sales_orders', null),
  ('sale_items', 'sales', null),
  ('sales_returns', 'sales', null),
  ('stock_movements', 'sales', null),
  ('sales_return_items', 'sales_returns', null),
  ('stock_movements', 'sales_returns', null),
  ('order_returns', 'sales_orders', null),
  ('order_return_items', 'order_returns', null),
  ('stock_movements', 'order_returns', null);

create or replace function private.names_in(data jsonb) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_object_agg(named.id, coalesce(private.staff_name(named.id), named.name)), '{}')
  from private.record_names as named
  where named.id = any (array(
    select value::uuid from jsonb_each_text(data)
    where value ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
  ))
$$;

create or replace function private.read_record_history(
  table_name text,
  record_id uuid,
  after_id bigint,
  page_size integer
) returns table (
  id bigint,
  source_table text,
  action public.audit_action,
  before_data jsonb,
  after_data jsonb,
  hidden_columns text[],
  names jsonb,
  staff_name text,
  occurred_at timestamptz,
  reason text,
  permission_granted_by text
)
language sql stable security definer set search_path = ''
as $$
  select
    entry.id,
    entry.table_name,
    entry.action,
    entry.before_data - secret.columns,
    entry.after_data - secret.columns,
    secret.columns,
    private.names_in(coalesce(entry.before_data, '{}') - secret.columns)
      || private.names_in(coalesce(entry.after_data, '{}') - secret.columns),
    private.staff_name(entry.staff_id),
    entry.occurred_at,
    entry.reason,
    private.staff_name(entry.permission_granted_by)
  from public.audit_log as entry
  cross join lateral (
    select array(
      select hidden.column_name
      from private.secret_columns as hidden
      where hidden.table_name = entry.table_name
        and (entry.before_data ? hidden.column_name or entry.after_data ? hidden.column_name)
        and not coalesce(private.holds_permission(entry.brand_id, hidden.permission), false)
      order by hidden.column_name
    ) as columns
  ) as secret
  where (
      entry.record_id = read_record_history.record_id and entry.table_name = read_record_history.table_name
      or entry.parent_id = read_record_history.record_id
        and exists (
          select from private.history_parents as parents
          where parents.child_table = entry.table_name
            and parents.parent_table = read_record_history.table_name
            and (
              parents.roles is null
              or entry.brand_id in (select private.brand_ids_with_role(parents.roles))
            )
        )
    )
    and (read_record_history.after_id is null or entry.id < read_record_history.after_id)
    and (entry.brand_id is null or entry.brand_id in (select private.accessible_brand_ids()))
    and (
      entry.action <> 'permission'
      or entry.brand_id is null
      or entry.brand_id in (select private.managed_brand_ids())
      or read_record_history.record_id = (select private.current_staff_id())
    )
  order by entry.id desc
  limit least(greatest(read_record_history.page_size, 1), 100)
$$;

create or replace function public.begin_sign_in(username text, ip_address text)
returns table (allowed boolean, email text)
language plpgsql security definer set search_path = ''
as $$
declare
  account text := lower(trim(begin_sign_in.username));
  tries_here integer;
  tries_everywhere integer;
  tries_from_address integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('sign_in:' || account, 0));

  delete from private.sign_in_attempts where attempted_at < now() - interval '15 minutes';

  select
    count(*) filter (where attempts.username = account and attempts.ip_address = begin_sign_in.ip_address),
    count(*) filter (where attempts.username = account),
    count(*) filter (where attempts.ip_address = begin_sign_in.ip_address)
  into tries_here, tries_everywhere, tries_from_address
  from private.sign_in_attempts as attempts
  where attempts.username = account or attempts.ip_address = begin_sign_in.ip_address;

  if tries_here >= 5 or tries_everywhere >= 30 or tries_from_address >= 100 then
    return query select false, null::text;
    return;
  end if;

  insert into private.sign_in_attempts (username, ip_address)
  values (account, begin_sign_in.ip_address);

  return query select true, (
    select users.email::text
    from public.staff
    join auth.users on users.id = staff.user_id
    where staff.username = account
  );
end
$$;

create or replace function private.may_send_error(user_id uuid) returns boolean
language sql set search_path = ''
as $$
  insert into private.error_log_limits as limits (user_id, started_at, sent)
  values (may_send_error.user_id, now(), 1)
  on conflict on constraint error_log_limits_pkey do update set
    started_at = case when limits.started_at > now() - interval '1 minute' then limits.started_at else now() end,
    sent = case when limits.started_at > now() - interval '1 minute' then limits.sent + 1 else 1 end
  returning sent <= case
    when exists (
      select from public.staff
      where staff.user_id = may_send_error.user_id and staff.status = 'active'
    ) then 20
    else 2
  end
$$;
create index sign_in_attempts_ip_address_idx on private.sign_in_attempts (ip_address);
