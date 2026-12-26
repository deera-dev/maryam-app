create type public.history_part as enum (
  'products',
  'stock',
  'fabrics',
  'supplies',
  'purchases',
  'suppliers',
  'cutting',
  'sewing',
  'finishing',
  'wages',
  'sales',
  'deliveries',
  'orders',
  'money',
  'staff',
  'salaries',
  'settings',
  'problem_reports',
  'drafts'
);
create type public.history_place as enum ('main', 'detail', 'effect', 'hidden');
create type public.history_sort as enum ('newest', 'oldest');

create table private.history_tables (
  table_name text primary key,
  place public.history_place not null,
  parts public.history_part[] not null default '{}'
);

alter table private.history_tables enable row level security;

insert into private.history_tables (table_name, place, parts) values
  ('product_models', 'main', '{products,cutting}'),
  ('product_prices', 'main', '{products}'),
  ('product_model_costs', 'main', '{products}'),
  ('product_items', 'hidden', '{}'),
  ('fiscal_periods', 'detail', '{products}'),
  ('stock_counts', 'main', '{stock}'),
  ('stock_count_items', 'detail', '{stock}'),
  ('stock_openings', 'main', '{stock}'),
  ('stock_movements', 'effect', '{}'),
  ('fabrics', 'main', '{fabrics}'),
  ('fabric_colorways', 'detail', '{fabrics}'),
  ('fabric_types', 'main', '{fabrics}'),
  ('colors', 'main', '{fabrics}'),
  ('supplies', 'main', '{supplies}'),
  ('supply_types', 'main', '{supplies}'),
  ('supply_usages', 'main', '{supplies}'),
  ('supply_usage_lots', 'hidden', '{}'),
  ('purchases', 'main', '{purchases}'),
  ('fabric_lots', 'detail', '{purchases,fabrics}'),
  ('supply_lots', 'detail', '{purchases,supplies}'),
  ('suppliers', 'main', '{suppliers}'),
  ('cutters', 'main', '{cutting}'),
  ('work_orders', 'main', '{cutting}'),
  ('work_order_sizes', 'detail', '{cutting}'),
  ('work_order_combinations', 'detail', '{cutting}'),
  ('cutting_results', 'detail', '{cutting}'),
  ('fabric_usages', 'detail', '{cutting}'),
  ('sewing_cards', 'main', '{sewing}'),
  ('sewing_card_items', 'detail', '{sewing}'),
  ('sewing_workshops', 'main', '{sewing}'),
  ('wage_rates', 'main', '{sewing}'),
  ('product_model_wages', 'main', '{sewing}'),
  ('inspections', 'main', '{sewing}'),
  ('inspection_items', 'detail', '{sewing}'),
  ('reject_reasons', 'main', '{sewing}'),
  ('finishing_tasks', 'main', '{finishing}'),
  ('finishing_rates', 'main', '{finishing}'),
  ('finishing_work_logs', 'main', '{finishing}'),
  ('finishing_defects', 'main', '{finishing}'),
  ('finishing_batches', 'main', '{finishing}'),
  ('finishing_batch_items', 'detail', '{finishing}'),
  ('workers', 'main', '{wages}'),
  ('worker_payment_accounts', 'detail', '{wages}'),
  ('wage_payments', 'main', '{wages}'),
  ('cash_advance_movements', 'detail', '{wages,salaries}'),
  ('pay_adjustments', 'main', '{wages}'),
  ('planned_repayments', 'main', '{wages}'),
  ('deduction_proposals', 'detail', '{wages}'),
  ('sales', 'main', '{sales}'),
  ('sale_items', 'detail', '{sales}'),
  ('sales_returns', 'main', '{sales}'),
  ('sales_return_items', 'detail', '{sales}'),
  ('cash_closings', 'main', '{sales}'),
  ('delivery_notes', 'main', '{deliveries}'),
  ('delivery_note_items', 'detail', '{deliveries}'),
  ('sales_orders', 'main', '{orders}'),
  ('sales_order_items', 'detail', '{orders}'),
  ('sales_order_payments', 'detail', '{orders}'),
  ('order_returns', 'main', '{orders}'),
  ('order_return_items', 'detail', '{orders}'),
  ('customers', 'detail', '{orders,sales}'),
  ('resellers', 'main', '{orders}'),
  ('cash_entries', 'main', '{money}'),
  ('cash_categories', 'main', '{money}'),
  ('payable_payments', 'main', '{money}'),
  ('payable_payment_items', 'detail', '{money}'),
  ('payables', 'effect', '{}'),
  ('cash_movements', 'effect', '{}'),
  ('cash_accounts', 'main', '{money,settings}'),
  ('staff', 'main', '{staff}'),
  ('company_owners', 'detail', '{staff}'),
  ('company_developers', 'detail', '{staff}'),
  ('staff_brand_roles', 'detail', '{staff}'),
  ('staff_permissions', 'detail', '{staff}'),
  ('staff_locations', 'detail', '{staff}'),
  ('password_requests', 'detail', '{staff}'),
  ('staff_salaries', 'detail', '{salaries}'),
  ('salary_components', 'main', '{salaries}'),
  ('salary_payments', 'main', '{salaries}'),
  ('salary_payment_lines', 'detail', '{salaries}'),
  ('salary_adjustments', 'main', '{salaries}'),
  ('companies', 'main', '{settings}'),
  ('brands', 'main', '{settings}'),
  ('brand_settings', 'main', '{settings}'),
  ('document_prefixes', 'detail', '{settings}'),
  ('locations', 'main', '{settings}'),
  ('store_accounts', 'detail', '{settings}'),
  ('sizes', 'main', '{settings}'),
  ('print_offsets', 'main', '{settings}'),
  ('problem_reports', 'main', '{problem_reports}'),
  ('form_drafts', 'effect', '{drafts}');

create function private.history_company_id(brand_id uuid) returns uuid
language plpgsql stable security definer set search_path = ''
as $$
begin
  if history_company_id.brand_id is null
    or history_company_id.brand_id not in (select private.owned_brand_ids())
  then
    raise exception 'Only owners read the whole history' using errcode = '42501';
  end if;
  return (select brands.company_id from public.brands where brands.id = history_company_id.brand_id);
end
$$;

create function private.save_key(occurred_at timestamptz, staff_id uuid) returns text
language sql immutable set search_path = ''
as $$
  select (extract(epoch from occurred_at) * 1000000)::bigint || '_'
    || coalesce(staff_id, '00000000-0000-0000-0000-000000000000')
$$;

create function private.time_of_save(save_id text) returns timestamptz
language sql immutable set search_path = ''
as $$
  select '1970-01-01 00:00:00+00'::timestamptz + split_part(save_id, '_', 1)::bigint * interval '1 microsecond'
$$;

create function private.staff_of_save(save_id text) returns uuid
language sql immutable set search_path = ''
as $$
  select split_part(save_id, '_', 2)::uuid
$$;

create function private.names_of(ids uuid[]) returns jsonb
language sql stable security definer set search_path = ''
as $$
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
$$;

create function private.describe_save(
  company_id uuid,
  brand_id uuid,
  occurred_at timestamptz,
  staff_key uuid,
  after_order integer,
  page_size integer
) returns table (
  entry_count integer,
  entries jsonb,
  names jsonb,
  reason text,
  device text,
  permission_id uuid,
  permission_granted_by uuid
)
language sql stable security definer set search_path = ''
as $$
  with saved as (
    select entry.*, coalesce(tables.place, 'detail') as place
    from public.audit_log as entry
    left join private.history_tables as tables on tables.table_name = entry.table_name
    where entry.company_id = describe_save.company_id
      and entry.occurred_at = describe_save.occurred_at
      and coalesce(entry.staff_id, '00000000-0000-0000-0000-000000000000') = describe_save.staff_key
      and (entry.brand_id = describe_save.brand_id or entry.brand_id is null)
      and coalesce(tables.place, 'detail') <> 'hidden'
  ), told as (
    select saved.*, row_number() over (order by saved.place, saved.id)::integer as entry_order
    from saved
    where saved.table_name <> 'form_drafts'
      or not exists (select from saved as other where other.table_name <> 'form_drafts')
  ), page as (
    select
      told.*,
      told.before_data - secret.columns as shown_before,
      told.after_data - secret.columns as shown_after,
      first_entry.after_data - secret.columns as first_data,
      secret.columns
    from told
    left join lateral (
      select created.after_data
      from public.audit_log as created
      where told.place = 'detail' and told.action = 'update'
        and created.record_id = told.record_id and created.table_name = told.table_name
        and created.action = 'create'
      order by created.id
      limit 1
    ) as first_entry on true
    cross join lateral (
      select array(
        select hidden.column_name
        from private.secret_columns as hidden
        where hidden.table_name = told.table_name
          and (told.before_data ? hidden.column_name or told.after_data ? hidden.column_name)
          and not coalesce(private.holds_permission(told.brand_id, hidden.permission), false)
        order by hidden.column_name
      ) as columns
    ) as secret
    where told.entry_order > describe_save.after_order
      and told.entry_order <= describe_save.after_order + describe_save.page_size
  )
  select
    (select count(*)::integer from told),
    coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', page.id,
        'entry_order', page.entry_order,
        'source_table', page.table_name,
        'record_id', page.record_id,
        'parent_id', page.parent_id,
        'salary_staff_id', (
          select salaries.staff_id from public.staff_salaries as salaries
          where salaries.id = coalesce(page.parent_id, page.record_id)
        ),
        'document_number', page.document_number,
        'form_name', case when page.table_name = 'form_drafts' then (
          select started.after_data ->> 'form_name' from public.audit_log as started
          where started.record_id = page.record_id and started.table_name = 'form_drafts'
          order by started.id
          limit 1
        ) end,
        'action', page.action,
        'before_data', page.shown_before,
        'after_data', page.shown_after,
        'first_data', page.first_data,
        'hidden_columns', page.columns
      ) order by page.entry_order)
      from page
    ), '[]'),
    private.names_of(array(
      select unnest(
        private.history_links(
          page.record_id, page.parent_id, array[page.shown_before, page.shown_after, page.first_data]
        )
      )
      from page
    )),
    (select told.reason from told where told.reason is not null order by told.entry_order limit 1),
    (select told.device from told where told.device is not null order by told.entry_order limit 1),
    given.permission_id,
    given.permission_granted_by
  from (select) as one
  left join lateral (
    select told.permission_id, told.permission_granted_by
    from told
    where told.permission_granted_by is not null
    order by told.entry_order
    limit 1
  ) as given on true
$$;

create function public.list_history(
  brand_id uuid,
  search text default '',
  only_staff uuid[] default '{}',
  only_actions public.audit_action[] default '{}',
  only_parts public.history_part[] default '{}',
  only_givers uuid[] default '{}',
  changed_from date default null,
  changed_until date default null,
  sort public.history_sort default 'newest',
  after_id text default null,
  page_size integer default 30
) returns table (
  id text,
  occurred_at timestamptz,
  staff_name text,
  reason text,
  device text,
  permission_granted_by text,
  permission_granted_at timestamptz,
  entry_count integer,
  entries jsonb,
  names jsonb
)
language plpgsql stable security definer set search_path = '' set plan_cache_mode = force_custom_plan
as $$
#variable_conflict use_column
declare
  company uuid := private.history_company_id(list_history.brand_id);
  app_itself constant uuid := '00000000-0000-0000-0000-000000000000';
  words text := nullif(trim(list_history.search), '');
  pattern text := private.search_pattern(list_history.search);
  named_ids uuid[] := '{}';
  part_tables text[] := array(
    select tables.table_name from private.history_tables as tables where tables.parts && only_parts
  );
  left_out text[] := array(
    select tables.table_name from private.history_tables as tables
    where tables.place = 'hidden' or tables.table_name = 'form_drafts' and cardinality(part_tables) = 0
      or tables.place = 'effect' and tables.table_name <> 'form_drafts' and cardinality(only_actions) > 0
  );
  starts_at timestamptz := changed_from::timestamp at time zone 'Asia/Jakarta';
  ends_at timestamptz := (changed_until + 1)::timestamp at time zone 'Asia/Jakarta';
  last_time timestamptz := private.time_of_save(after_id);
  last_staff uuid := private.staff_of_save(after_id);
begin
  if words is not null then
    named_ids := array(
      select named.id from private.record_names as named
      where named.name ilike pattern
      order by length(named.name), named.name
      limit 500
    );
  end if;

  return query
  with matching as not materialized (
    select entry.occurred_at, coalesce(entry.staff_id, app_itself) as staff_key
    from public.audit_log as entry
    where entry.company_id = company
      and (entry.brand_id = list_history.brand_id or entry.brand_id is null)
      and entry.table_name <> all (left_out)
      and (cardinality(only_parts) = 0 or entry.table_name = any (part_tables))
      and (cardinality(only_actions) = 0 or entry.action = any (only_actions))
      and (
        cardinality(only_staff) = 0
        or entry.staff_id = any (only_staff)
        or app_itself = any (only_staff) and entry.staff_id is null
      )
      and (cardinality(only_givers) = 0 or entry.permission_granted_by = any (only_givers))
      and (starts_at is null or entry.occurred_at >= starts_at)
      and (ends_at is null or entry.occurred_at < ends_at)
      and (
        words is null
        or entry.search_text ilike pattern
        or entry.linked_ids && named_ids
        or entry.staff_id = any (named_ids)
      )
  ), saves as (
    (
      select distinct matching.occurred_at, matching.staff_key
      from matching
      where sort = 'newest'
        and (last_time is null or matching.occurred_at <= last_time)
        and (last_time is null or (matching.occurred_at, matching.staff_key) < (last_time, last_staff))
      order by matching.occurred_at desc, matching.staff_key desc
      limit least(greatest(page_size, 1), 100)
    )
    union all
    (
      select distinct matching.occurred_at, matching.staff_key
      from matching
      where sort = 'oldest'
        and (last_time is null or matching.occurred_at >= last_time)
        and (last_time is null or (matching.occurred_at, matching.staff_key) > (last_time, last_staff))
      order by matching.occurred_at, matching.staff_key
      limit least(greatest(page_size, 1), 100)
    )
  )
  select
    private.save_key(saves.occurred_at, saves.staff_key),
    saves.occurred_at,
    (select named.name from private.record_names as named where named.id = saves.staff_key),
    save.reason,
    save.device,
    (select named.name from private.record_names as named where named.id = save.permission_granted_by),
    (
      select given.occurred_at from public.audit_log as given
      where given.record_id = save.permission_id and given.table_name = 'staff_permissions'
      order by given.id
      limit 1
    ),
    save.entry_count,
    save.entries,
    save.names
  from saves
  cross join lateral private.describe_save(
    company, list_history.brand_id, saves.occurred_at, saves.staff_key, 0, 8
  ) as save
  order by
    case when sort = 'oldest' then saves.occurred_at end,
    case when sort = 'oldest' then saves.staff_key end,
    saves.occurred_at desc,
    saves.staff_key desc;
end
$$;

create function public.list_history_entries(
  brand_id uuid,
  save_id text,
  after_order integer default 0,
  page_size integer default 50
) returns table (entries jsonb, names jsonb)
language sql stable security definer set search_path = ''
as $$
  select save.entries, save.names
  from private.describe_save(
    private.history_company_id(list_history_entries.brand_id),
    list_history_entries.brand_id,
    private.time_of_save(list_history_entries.save_id),
    private.staff_of_save(list_history_entries.save_id),
    greatest(list_history_entries.after_order, 0),
    least(greatest(list_history_entries.page_size, 1), 100)
  ) as save
$$;

create function public.list_history_people(brand_id uuid) returns table (
  id uuid,
  name text,
  made_changes boolean,
  gave_permission boolean
)
language sql stable security definer set search_path = ''
as $$
  select * from (
    select
      people.id,
      coalesce(people.full_name, people.username) as name,
      exists (select from public.audit_log as entry where entry.staff_id = people.id) as made_changes,
      exists (select from public.audit_log as entry where entry.permission_granted_by = people.id) as gave_permission
    from public.staff as people
    where people.company_id = private.history_company_id(list_history_people.brand_id)
  ) as listed
  where listed.made_changes or listed.gave_permission
  order by listed.name, listed.id
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.list_history(
    uuid, text, uuid[], public.audit_action[], public.history_part[], uuid[], date, date, public.history_sort, text,
    integer
  ),
  public.list_history_entries(uuid, text, integer, integer),
  public.list_history_people(uuid)
to authenticated;
