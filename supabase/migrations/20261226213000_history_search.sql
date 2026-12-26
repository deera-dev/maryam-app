do $$
begin
  execute 'create or replace view private.record_names as '
    || rtrim(pg_get_viewdef('private.record_names'::regclass), '; ' || chr(10))
    || $names$
  union all
  select id, number from public.sewing_cards
  union all
  select id, document_number from public.purchases
  union all
  select id, document_number from public.wage_payments
  union all
  select id, document_number from public.salary_payments
  union all
  select salaries.id, coalesce(owner.full_name, owner.username)
  from public.staff_salaries as salaries
  join public.staff as owner on owner.id = salaries.staff_id
  union all
  select id, document_number from public.sales
  union all
  select id, document_number from public.sales_returns
  union all
  select id, document_number from public.cash_closings
  union all
  select id, document_number from public.sales_orders
  union all
  select id, document_number from public.order_returns
  union all
  select id, name from public.customers
  union all
  select id, document_number from public.delivery_notes
  union all
  select id, document_number from public.stock_counts
  union all
  select openings.id, models.code
  from public.stock_openings as openings
  join public.product_models as models on models.id = openings.product_model_id
  union all
  select id, document_number from public.cash_entries
  union all
  select id, document_number from public.payable_payments
$names$;
end
$$;

create function private.history_text(document_number text, reason text, data jsonb[]) returns text
language sql immutable set search_path = ''
as $$
  select nullif(concat_ws(' ', document_number, reason, (
    select string_agg(distinct field.value #>> '{}', ' ')
    from unnest(data) as side
    cross join lateral jsonb_each(coalesce(side, '{}')) as field
    where jsonb_typeof(field.value) = 'string'
      and field.key <> all (array[
        'label', 'account_number', 'phone', 'whatsapp_number', 'photo_path', 'avatar_path', 'logo_path',
        'primary_color', 'document_number'
      ])
      and field.value #>> '{}' !~ '^([0-9a-f]{8}-[0-9a-f]{4}-|[0-9]{4}-[0-9]{2}-[0-9]{2}($|T))'
  )), '')
$$;

create function private.history_links(record_id uuid, parent_id uuid, data jsonb[]) returns uuid[]
language sql immutable set search_path = ''
as $$
  select array_agg(distinct link) from (
    select record_id as link
    union all
    select parent_id where parent_id is not null
    union all
    select (field.value #>> '{}')::uuid
    from unnest(data) as side
    cross join lateral jsonb_each(coalesce(side, '{}')) as field
    where jsonb_typeof(field.value) = 'string'
      and field.value #>> '{}' ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
      and field.key <> all (array['id', 'company_id', 'brand_id', 'created_by', 'user_id', 'editing_key'])
  ) as linked
$$;

alter table public.audit_log
  add column search_text text generated always as (
    case when table_name <> 'form_drafts'
      then private.history_text(document_number, reason, array[before_data, after_data])
    end
  ) stored,
  add column linked_ids uuid[] generated always as (
    private.history_links(record_id, parent_id, array[before_data, after_data])
  ) stored;

create index audit_log_search_text_idx on public.audit_log
using gin (search_text extensions.gin_trgm_ops);
create index audit_log_linked_ids_idx on public.audit_log using gin (linked_ids);
create index audit_log_company_id_action_occurred_at_idx on public.audit_log (company_id, action, occurred_at desc);
create index audit_log_company_id_table_name_occurred_at_idx on public.audit_log
(company_id, table_name, occurred_at desc);
drop index public.audit_log_permission_granted_by_idx;
create index audit_log_permission_granted_by_occurred_at_idx on public.audit_log (permission_granted_by, occurred_at desc)
where permission_granted_by is not null;
