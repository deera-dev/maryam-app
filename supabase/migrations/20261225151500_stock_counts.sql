insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, 'stock_count', 'SO' from public.brands
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id and taken.prefix = 'SO'
);

create type public.stock_difference_reason as enum ('lost', 'damaged', 'misrecorded', 'other');

create table public.stock_counts (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  location_id uuid not null,
  document_number text not null,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  finished_at timestamptz,
  finished_by uuid references public.staff (id),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create unique index stock_counts_open_key on public.stock_counts (location_id)
where finished_at is null and voided_at is null;
create index stock_counts_brand_id_created_at_idx on public.stock_counts (brand_id, created_at desc);
create index stock_counts_location_id_idx on public.stock_counts (location_id, brand_id);
create index stock_counts_created_by_idx on public.stock_counts (created_by);
create index stock_counts_finished_by_idx on public.stock_counts (finished_by);
create index stock_counts_voided_by_idx on public.stock_counts (voided_by);

create table public.stock_count_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  stock_count_id uuid not null,
  product_item_id uuid not null,
  system_quantity integer not null check (system_quantity >= 0),
  counted_quantity integer not null check (counted_quantity >= 0),
  reason public.stock_difference_reason,
  reason_note text check (length(reason_note) <= 200),
  counted_at timestamptz not null default now(),
  counted_by uuid references public.staff (id) default private.current_staff_id(),
  unique (stock_count_id, product_item_id),
  foreign key (stock_count_id, brand_id) references public.stock_counts (id, brand_id),
  foreign key (product_item_id, brand_id) references public.product_items (id, brand_id)
);

create index stock_count_items_brand_id_idx on public.stock_count_items (brand_id);
create index stock_count_items_stock_count_id_idx on public.stock_count_items (stock_count_id, brand_id);
create index stock_count_items_product_item_id_idx on public.stock_count_items (product_item_id, brand_id);
create index stock_count_items_counted_by_idx on public.stock_count_items (counted_by);

alter table public.stock_counts enable row level security;
alter table public.stock_count_items enable row level security;
grant select on public.stock_counts, public.stock_count_items to authenticated;

create policy "stock staff read stock counts of their brands" on public.stock_counts
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,cashier,finishing,finance}')));
create policy "stock staff read counted items of their brands" on public.stock_count_items
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,cashier,finishing,finance}')));

create trigger write_audit_log after insert or update or delete on public.stock_counts
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.stock_count_items
for each row execute function private.write_audit_log('stock_count_id');

insert into private.draft_forms (form_name, roles) values
  ('stock_count', '{distribution,cashier}'),
  ('counted_model', '{distribution,cashier}'),
  ('finish_stock_count', '{}');

create or replace view private.record_names as
  select id, coalesce(full_name, username) as name from public.staff
  union all
  select id, name from public.brands
  union all
  select id, name from public.locations
  union all
  select id, name from public.sizes
  union all
  select id, name from public.suppliers
  union all
  select id, name from public.cash_accounts
  union all
  select id, name from public.fabric_types
  union all
  select id, name from public.colors
  union all
  select id, name from public.supply_types
  union all
  select id, concat_ws(' ', vendor_code, name) from public.fabrics
  union all
  select colorways.id, concat_ws(' ', colorways.code, colors.name)
  from public.fabric_colorways as colorways
  join public.colors on colors.id = colorways.color_id
  union all
  select id, name from public.supplies
  union all
  select id, name from public.cutters
  union all
  select id, name from public.fiscal_periods
  union all
  select id, code from public.product_models
  union all
  select id, code from public.fabric_lots
  union all
  select id, name from public.workers
  union all
  select id, name from public.sewing_workshops
  union all
  select items.id, concat_ws(' ', models.code, items.color_name, items.size_name)
  from private.product_item_names as items
  join public.product_models as models on models.id = items.product_model_id;

create function private.keeps_location(brand_id uuid, location_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select keeps_location.brand_id in (select private.brand_ids_with_role('{distribution}'))
    or exists (
      select from public.staff_brand_roles as roles
      join public.staff_locations as places on places.staff_id = roles.staff_id and places.brand_id = roles.brand_id
      where roles.staff_id = (select private.current_staff_id())
        and roles.brand_id = keeps_location.brand_id
        and roles.role = 'cashier'
        and places.location_id = keeps_location.location_id
    )
$$;

create function private.require_location_keeper(brand_id uuid, location_id uuid) returns void
language plpgsql stable set search_path = ''
as $$
begin
  if private.keeps_location(require_location_keeper.brand_id, require_location_keeper.location_id) is not true then
    raise exception 'This location is kept by someone else' using errcode = '42501';
  end if;
end
$$;

create function private.lock_open_count(stock_count_id uuid) returns public.stock_counts
language plpgsql set search_path = ''
as $$
declare
  stock_count public.stock_counts;
begin
  select * into stock_count from public.stock_counts
  where stock_counts.id = lock_open_count.stock_count_id
  for no key update;

  perform private.require_brand(stock_count.brand_id, '{distribution,cashier}');
  if stock_count.finished_at is not null or stock_count.voided_at is not null then
    raise exception 'This count is closed' using errcode = 'SC001';
  end if;
  return stock_count;
end
$$;

create function public.start_stock_count(
  stock_count_id uuid,
  brand_id uuid,
  location_id uuid,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_brand(start_stock_count.brand_id, '{distribution,cashier}');
  perform private.require_stock_location(start_stock_count.brand_id, start_stock_count.location_id);
  perform private.require_location_keeper(start_stock_count.brand_id, start_stock_count.location_id);

  insert into public.stock_counts (id, brand_id, location_id, document_number, note)
  values (
    start_stock_count.stock_count_id,
    start_stock_count.brand_id,
    start_stock_count.location_id,
    private.next_document_number(start_stock_count.brand_id, 'stock_count'),
    private.clean_text(start_stock_count.note)
  );
  perform private.finish_draft(start_stock_count.draft_id, start_stock_count.editing_key);
end
$$;

create function private.counted_lines(location_id uuid, product_model_id uuid, pieces jsonb) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_agg(jsonb_build_object(
    'product_item_id', items.id,
    'system_quantity', coalesce((
      select balances.quantity from private.stock_balances as balances
      where balances.product_item_id = items.id and balances.location_id = counted_lines.location_id
    ), 0),
    'counted_quantity', coalesce(piece.quantity, 0)
  ))
  from public.product_items as items
  left join jsonb_to_recordset(counted_lines.pieces) as piece (product_item_id uuid, quantity integer)
    on piece.product_item_id = items.id
  where items.product_model_id = counted_lines.product_model_id
$$;

create function public.save_counted_model(
  stock_count_id uuid,
  product_model_id uuid,
  pieces jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  stock_count public.stock_counts := private.lock_open_count(save_counted_model.stock_count_id);
  lines jsonb;
begin
  perform private.require_location_keeper(stock_count.brand_id, stock_count.location_id);
  perform private.lock_kept_model(stock_count.brand_id, save_counted_model.product_model_id);

  if jsonb_array_length(save_counted_model.pieces) = 0 or exists (
    select from jsonb_to_recordset(save_counted_model.pieces) as piece (quantity integer)
    where piece.quantity is null or piece.quantity < 0
  ) then
    raise exception 'A count needs quantities' using errcode = 'ST005';
  end if;
  if exists (
    select from jsonb_to_recordset(save_counted_model.pieces) as piece (product_item_id uuid)
    where not exists (
      select from public.product_items as items
      where items.id = piece.product_item_id and items.product_model_id = save_counted_model.product_model_id
    )
  ) then
    raise exception 'This model has no such color and size' using errcode = 'ST003';
  end if;
  if exists (
    select from private.stock_balances as balances
    join public.product_items as items on items.id = balances.product_item_id
    where items.product_model_id = save_counted_model.product_model_id
      and balances.location_id = stock_count.location_id
      and balances.quantity <> 0
      and not exists (
        select from jsonb_to_recordset(save_counted_model.pieces) as piece (product_item_id uuid)
        where piece.product_item_id = items.id
      )
  ) then
    raise exception 'Some recorded goods were not counted' using errcode = 'SC002';
  end if;

  lines := private.counted_lines(stock_count.location_id, save_counted_model.product_model_id, save_counted_model.pieces);
  delete from public.stock_count_items as counted
  using jsonb_to_recordset(lines) as line (product_item_id uuid, system_quantity integer, counted_quantity integer)
  where counted.stock_count_id = stock_count.id
    and counted.product_item_id = line.product_item_id
    and (counted.system_quantity, counted.counted_quantity) <> (line.system_quantity, line.counted_quantity);
  insert into public.stock_count_items (
    brand_id, stock_count_id, product_item_id, system_quantity, counted_quantity
  )
  select stock_count.brand_id, stock_count.id, line.product_item_id, line.system_quantity, line.counted_quantity
  from jsonb_to_recordset(lines) as line (product_item_id uuid, system_quantity integer, counted_quantity integer)
  on conflict do nothing;

  perform private.finish_draft(save_counted_model.draft_id, save_counted_model.editing_key);
end
$$;

create function public.remove_counted_model(stock_count_id uuid, product_model_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  stock_count public.stock_counts := private.lock_open_count(remove_counted_model.stock_count_id);
begin
  perform private.require_location_keeper(stock_count.brand_id, stock_count.location_id);
  delete from public.stock_count_items as counted
  using public.product_items as items
  where counted.stock_count_id = stock_count.id
    and items.id = counted.product_item_id
    and items.product_model_id = remove_counted_model.product_model_id;
end
$$;

create function public.finish_stock_count(
  stock_count_id uuid,
  reasons jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  stock_count public.stock_counts := private.lock_open_count(finish_stock_count.stock_count_id);
begin
  perform private.require_brand(stock_count.brand_id, '{}');

  update public.stock_count_items as counted set
    reason = given.reason,
    reason_note = private.clean_text(given.note)
  from jsonb_to_recordset(finish_stock_count.reasons)
    as given (product_item_id uuid, reason public.stock_difference_reason, note text)
  where counted.stock_count_id = stock_count.id
    and counted.product_item_id = given.product_item_id
    and counted.counted_quantity <> counted.system_quantity;

  if not exists (
    select from public.stock_count_items as counted where counted.stock_count_id = stock_count.id
  ) then
    raise exception 'Nothing was counted' using errcode = 'SC004';
  end if;
  if exists (
    select from public.stock_count_items as counted
    where counted.stock_count_id = stock_count.id
      and counted.counted_quantity <> counted.system_quantity
      and (counted.reason is null or (counted.reason = 'other' and counted.reason_note is null))
  ) then
    raise exception 'Every difference needs a reason' using errcode = 'SC003';
  end if;

  perform private.add_stock_movements(
    stock_count.brand_id,
    'stock_count',
    stock_count.id,
    stock_count.document_number,
    (
      select coalesce(jsonb_agg(jsonb_build_object(
        'product_item_id', counted.product_item_id,
        'location_id', stock_count.location_id,
        'quantity', counted.counted_quantity - counted.system_quantity
      )), '[]')
      from public.stock_count_items as counted
      where counted.stock_count_id = stock_count.id
    )
  );
  update public.stock_counts as current_count set
    finished_at = now(),
    finished_by = private.current_staff_id()
  where current_count.id = stock_count.id;
  perform private.finish_draft(finish_stock_count.draft_id, finish_stock_count.editing_key);
end
$$;

create function public.void_stock_count(stock_count_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  stock_count public.stock_counts;
  given_reason text;
begin
  select * into stock_count from public.stock_counts
  where stock_counts.id = void_stock_count.stock_count_id
  for no key update;

  perform private.require_brand(stock_count.brand_id, '{distribution,cashier}');
  perform private.require_location_keeper(stock_count.brand_id, stock_count.location_id);
  if stock_count.voided_at is not null then
    raise exception 'This count was already voided' using errcode = 'SC001';
  end if;
  given_reason := private.require_void(
    stock_count.brand_id,
    coalesce(stock_count.finished_by, stock_count.created_by),
    coalesce(stock_count.finished_at, now()),
    void_stock_count.reason
  );

  perform private.reverse_stock_movements('stock_count', stock_count.id);
  update public.stock_counts as current_count set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_count.id = stock_count.id;
end
$$;

create type public.stock_count_status as enum ('open', 'finished', 'voided');
create type public.stock_count_sort as enum ('newest', 'difference');

create function private.stock_count_status(stock_count public.stock_counts) returns public.stock_count_status
language sql immutable set search_path = ''
as $$
  select (case
    when stock_count.voided_at is not null then 'voided'
    when stock_count.finished_at is not null then 'finished'
    else 'open'
  end)::public.stock_count_status
$$;

create function public.list_stock_counts(
  brand_id uuid,
  search text default '',
  only_location_ids uuid[] default '{}',
  only_statuses public.stock_count_status[] default '{}',
  only_with_difference boolean default false,
  started_from date default null,
  started_until date default null,
  sort public.stock_count_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  location_name text,
  status public.stock_count_status,
  model_count integer,
  difference integer,
  created_at timestamptz,
  created_by_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_stock_counts.search);
begin
  perform private.require_brand(list_stock_counts.brand_id, '{distribution,cashier,finishing,finance}');

  return query
  with counted as (
    select
      lines.stock_count_id,
      count(distinct items.product_model_id)::integer as model_count,
      sum(abs(lines.counted_quantity - lines.system_quantity))::integer as difference,
      bool_or(models.code ilike pattern) as has_code
    from public.stock_count_items as lines
    join public.product_items as items on items.id = lines.product_item_id
    join public.product_models as models on models.id = items.product_model_id
    where lines.brand_id = list_stock_counts.brand_id
    group by lines.stock_count_id
  ), shown as (
    select
      counts.id,
      counts.document_number,
      counts.location_id,
      counts.created_at,
      counts.created_by,
      private.stock_count_status(counts) as status,
      coalesce(counted.model_count, 0) as model_count,
      coalesce(counted.difference, 0) as difference,
      case sort when 'difference' then coalesce(counted.difference, 0) else 0 end as number_key
    from public.stock_counts as counts
    left join counted on counted.stock_count_id = counts.id
    where counts.brand_id = list_stock_counts.brand_id
      and (counts.document_number ilike pattern or counted.has_code)
  )
  select
    shown.id,
    shown.document_number,
    (select locations.name from public.locations where locations.id = shown.location_id),
    shown.status,
    shown.model_count,
    shown.difference,
    shown.created_at,
    private.staff_name(shown.created_by)
  from shown
  where (cardinality(only_location_ids) = 0 or shown.location_id = any (only_location_ids))
    and case
      when cardinality(only_statuses) = 0 then shown.status <> 'voided'
      else shown.status = any (only_statuses)
    end
    and (not only_with_difference or shown.difference > 0)
    and (started_from is null or shown.created_at >= started_from::timestamp at time zone 'Asia/Jakarta')
    and (started_until is null or shown.created_at < (started_until + 1)::timestamp at time zone 'Asia/Jakarta')
    and (
      after_id is null
      or (shown.number_key, shown.created_at, shown.id) < (
        select last_seen.number_key, last_seen.created_at, last_seen.id from shown as last_seen where last_seen.id = after_id
      )
    )
  order by shown.number_key desc, shown.created_at desc, shown.id desc
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.counted_models(stock_count_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(model.value order by model.code, model.id), '[]')
  from (
    select
      models.id,
      models.code,
      jsonb_build_object(
        'id', models.id,
        'code', models.code,
        'period_label', private.period_label(models.id),
        'counted', sum(counted.counted_quantity),
        'difference', sum(abs(counted.counted_quantity - counted.system_quantity)),
        'items', jsonb_agg(
          jsonb_build_object(
            'id', items.id,
            'color_name', items.color_name,
            'size_id', items.size_id,
            'size_name', items.size_name,
            'recorded', counted.system_quantity,
            'counted', counted.counted_quantity,
            'reason', counted.reason,
            'reason_note', counted.reason_note
          )
          order by items.color_order, items.size_order, items.size_name
        )
      ) as value
    from public.stock_count_items as counted
    join private.product_item_names as items on items.id = counted.product_item_id
    join public.product_models as models on models.id = items.product_model_id
    where counted.stock_count_id = counted_models.stock_count_id
    group by models.id
  ) as model
$$;

create function public.get_stock_count(stock_count_id uuid) returns table (
  id uuid,
  document_number text,
  location_id uuid,
  location_name text,
  status public.stock_count_status,
  note text,
  created_at timestamptz,
  created_by_name text,
  finished_at timestamptz,
  finished_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_count boolean,
  can_finish boolean,
  can_void boolean,
  own_void_until timestamptz,
  models jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  counts public.stock_counts;
  current_status public.stock_count_status;
  is_keeper boolean;
  own_until timestamptz;
begin
  select * into counts from public.stock_counts where stock_counts.id = get_stock_count.stock_count_id;
  if counts.id is null then
    return;
  end if;
  perform private.require_brand(counts.brand_id, '{distribution,cashier,finishing,finance}');
  current_status := private.stock_count_status(counts);
  is_keeper := private.keeps_location(counts.brand_id, counts.location_id);
  own_until := private.own_void_until(
    coalesce(counts.finished_by, counts.created_by), coalesce(counts.finished_at, now())
  );

  return query select
    counts.id,
    counts.document_number,
    counts.location_id,
    (select locations.name from public.locations where locations.id = counts.location_id),
    current_status,
    counts.note,
    counts.created_at,
    private.staff_name(counts.created_by),
    counts.finished_at,
    private.staff_name(counts.finished_by),
    counts.voided_at,
    private.staff_name(counts.voided_by),
    counts.void_reason,
    current_status = 'open' and is_keeper,
    current_status = 'open' and counts.brand_id in (select private.managed_brand_ids()),
    current_status <> 'voided' and is_keeper
      and (own_until is not null or private.holds_permission(counts.brand_id, 'void_transaction')),
    case when current_status = 'finished' then own_until end,
    private.counted_models(counts.id);
end
$$;

create or replace function public.my_waiting_work(brand_id uuid) returns table (
  kind public.waiting_kind,
  amount integer
)
language sql stable set search_path = ''
as $$
  select 'staff_approval'::public.waiting_kind, count(*)::integer
  from public.staff
  where staff.status = 'pending'
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
  union all
  select 'stock_count'::public.waiting_kind, count(*)::integer
  from public.stock_counts as counts
  where counts.brand_id = my_waiting_work.brand_id
    and counts.finished_at is null
    and counts.voided_at is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.start_stock_count(uuid, uuid, uuid, text, uuid, uuid),
  public.save_counted_model(uuid, uuid, jsonb, uuid, uuid),
  public.remove_counted_model(uuid, uuid),
  public.finish_stock_count(uuid, jsonb, uuid, uuid),
  public.void_stock_count(uuid, text),
  public.list_stock_counts(
    uuid, text, uuid[], public.stock_count_status[], boolean, date, date, public.stock_count_sort, uuid, integer
  ),
  public.get_stock_count(uuid)
to authenticated;
