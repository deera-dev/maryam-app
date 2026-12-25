create type public.work_order_status as enum ('uncut', 'cut', 'voided');
create type public.work_order_sort as enum ('uncut_first', 'newest', 'oldest', 'code');

create table public.work_orders (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  fiscal_period_id uuid not null,
  cutter_id uuid not null,
  sequence_number integer not null check (sequence_number > 0),
  main_fabric_id uuid not null,
  short_code text not null check (short_code ~ '^[A-Z]{3}$'),
  code text not null,
  ordered_on date not null,
  pattern_code text check (pattern_code = upper(pattern_code) and length(pattern_code) between 1 and 40),
  change_note text check (length(change_note) <= 1000),
  note text check (length(note) <= 1000),
  photo_path text check (photo_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}$'),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  foreign key (fiscal_period_id, brand_id) references public.fiscal_periods (id, brand_id),
  foreign key (cutter_id, brand_id) references public.cutters (id, brand_id),
  foreign key (main_fabric_id, brand_id) references public.fabrics (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create unique index work_orders_sequence_number_key
on public.work_orders (cutter_id, fiscal_period_id, sequence_number)
where voided_at is null;
create index work_orders_brand_id_ordered_on_idx on public.work_orders (brand_id, ordered_on desc);
create index work_orders_fiscal_period_id_idx on public.work_orders (fiscal_period_id, brand_id);
create index work_orders_cutter_id_idx on public.work_orders (cutter_id, brand_id);
create index work_orders_main_fabric_id_idx on public.work_orders (main_fabric_id, brand_id);
create index work_orders_created_by_idx on public.work_orders (created_by);
create index work_orders_voided_by_idx on public.work_orders (voided_by);

create table public.work_order_sizes (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  work_order_id uuid not null,
  size_id uuid not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (work_order_id, size_id),
  foreign key (work_order_id, brand_id) references public.work_orders (id, brand_id),
  foreign key (size_id, brand_id) references public.sizes (id, brand_id)
);

create index work_order_sizes_brand_id_idx on public.work_order_sizes (brand_id);
create index work_order_sizes_work_order_id_idx on public.work_order_sizes (work_order_id, brand_id);
create index work_order_sizes_size_id_idx on public.work_order_sizes (size_id, brand_id);
create index work_order_sizes_created_by_idx on public.work_order_sizes (created_by);

create table public.work_order_combinations (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  work_order_id uuid not null,
  fabric_id uuid not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (work_order_id, fabric_id),
  foreign key (work_order_id, brand_id) references public.work_orders (id, brand_id),
  foreign key (fabric_id, brand_id) references public.fabrics (id, brand_id)
);

create index work_order_combinations_brand_id_idx on public.work_order_combinations (brand_id);
create index work_order_combinations_work_order_id_idx on public.work_order_combinations (work_order_id, brand_id);
create index work_order_combinations_fabric_id_idx on public.work_order_combinations (fabric_id, brand_id);
create index work_order_combinations_created_by_idx on public.work_order_combinations (created_by);

alter table public.product_models
  add column work_order_id uuid,
  add foreign key (work_order_id, brand_id) references public.work_orders (id, brand_id);

create unique index product_models_work_order_id_key on public.product_models (work_order_id)
where voided_at is null;
create index product_models_work_order_id_idx on public.product_models (work_order_id, brand_id);

alter table public.work_orders enable row level security;
alter table public.work_order_sizes enable row level security;
alter table public.work_order_combinations enable row level security;

grant select on public.work_orders, public.work_order_sizes, public.work_order_combinations to authenticated;

create policy "production staff read work orders of their brands" on public.work_orders for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{cutting,fabric_warehouse,sewing}')));
create policy "production staff read work order sizes of their brands" on public.work_order_sizes for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{cutting,fabric_warehouse,sewing}')));
create policy "production staff read work order combinations of their brands" on public.work_order_combinations
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{cutting,fabric_warehouse,sewing}')));

create trigger write_audit_log after insert or update or delete on public.work_orders
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.work_order_sizes
for each row execute function private.write_audit_log('work_order_id');
create trigger write_audit_log after insert or update or delete on public.work_order_combinations
for each row execute function private.write_audit_log('work_order_id');

insert into private.draft_forms (form_name, roles) values
  ('work_order', '{cutting,fabric_warehouse}'),
  ('ordered_cutting', '{cutting,fabric_warehouse}');

create or replace function private.next_model_number(cutter_id uuid) returns integer
language sql stable set search_path = ''
as $$
  with taken as (
    select models.fiscal_period_id, models.sequence_number, models.voided_at is null as is_kept
    from public.product_models as models
    where models.cutter_id = next_model_number.cutter_id
    union all
    select orders.fiscal_period_id, orders.sequence_number, orders.voided_at is null
    from public.work_orders as orders
    where orders.cutter_id = next_model_number.cutter_id
  ), numbered as (
    select taken.sequence_number, bool_or(taken.is_kept) as is_kept
    from taken
    join public.fiscal_periods as periods on periods.id = taken.fiscal_period_id
    where periods.ends_on is null
    group by taken.sequence_number
  )
  select coalesce(
    min(numbered.sequence_number) filter (where not numbered.is_kept),
    max(numbered.sequence_number) + 1,
    1
  )
  from numbered
$$;

create function private.keep_ordered_number() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from public.work_orders as orders
    where orders.cutter_id = new.cutter_id
      and orders.fiscal_period_id = new.fiscal_period_id
      and orders.sequence_number = new.sequence_number
      and orders.voided_at is null
      and orders.id is distinct from new.work_order_id
  ) then
    raise exception 'This number is on a work order' using errcode = 'WO004';
  end if;
  return new;
end
$$;

create trigger keep_ordered_number before insert on public.product_models
for each row execute function private.keep_ordered_number();

create function private.is_cut(work_order_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.product_models as models
    where models.work_order_id = is_cut.work_order_id and models.voided_at is null
  )
$$;

create function private.lock_uncut_order(work_order_id uuid) returns public.work_orders
language plpgsql set search_path = ''
as $$
declare
  ordered public.work_orders;
begin
  select * into ordered from public.work_orders
  where work_orders.id = lock_uncut_order.work_order_id
  for update;
  perform private.require_brand(ordered.brand_id, '{cutting,fabric_warehouse}');
  if ordered.voided_at is not null then
    raise exception 'This work order was already voided' using errcode = 'WO001';
  end if;
  if private.is_cut(ordered.id) then
    raise exception 'This work order was already cut' using errcode = 'WO002';
  end if;
  return ordered;
end
$$;

create function private.require_photo(photo_path text) returns void
language plpgsql set search_path = ''
as $$
begin
  if (
    select count(*) from storage.objects
    where objects.bucket_id = 'product-photos'
      and objects.name in (require_photo.photo_path || '/large.jpg', require_photo.photo_path || '/small.jpg')
  ) <> 2 then
    raise exception 'The photo was not stored completely' using errcode = 'PD001';
  end if;
end
$$;

create or replace function private.may_add_product_photo(file_name text) returns boolean
language sql stable security definer set search_path = ''
as $$
  with file as (
    select split_part(file_name, '/', 1) as brand_id, split_part(file_name, '/', 2)::uuid as record_id
    where file_name ~ '^([0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/){3}(large|small)\.jpg$'
  )
  select exists (
    select from file
    left join public.product_models as models on models.id = file.record_id
    where case
      when models.id is null
      then file.brand_id in (select id::text from private.brand_ids_with_role('{cutting,fabric_warehouse}') as id)
      else models.brand_id::text = file.brand_id
        and models.voided_at is null
        and models.brand_id in (select private.brand_ids_with_role('{distribution}'))
    end
  )
$$;

create function public.save_work_order(
  work_order_id uuid,
  brand_id uuid,
  cutter_id uuid,
  ordered_on date,
  main_fabric_id uuid,
  combination_fabric_ids uuid[],
  size_ids uuid[],
  pattern_code text default null,
  change_note text default null,
  note text default null,
  photo_path text default null,
  short_code text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.work_orders;
  cutter public.cutters;
  fabric public.fabrics;
begin
  perform private.require_brand(save_work_order.brand_id, '{cutting,fabric_warehouse}');
  if exists (select from public.work_orders where work_orders.id = save_work_order.work_order_id) then
    ordered := private.lock_uncut_order(save_work_order.work_order_id);
  end if;

  select * into cutter from public.cutters
  where cutters.id = save_work_order.cutter_id and cutters.brand_id = save_work_order.brand_id
  for no key update;
  select * into fabric from public.fabrics
  where fabrics.id = save_work_order.main_fabric_id and fabrics.brand_id = save_work_order.brand_id;
  if cutter.id is null or fabric.id is null or ordered.brand_id <> save_work_order.brand_id then
    raise exception 'This cutter or fabric belongs to another brand' using errcode = '42501';
  end if;
  if coalesce(cardinality(save_work_order.size_ids), 0) = 0 then
    raise exception 'A work order needs sizes' using errcode = 'WO003';
  end if;

  ordered.photo_path := private.clean_text(save_work_order.photo_path);
  if ordered.photo_path is not null then
    if split_part(ordered.photo_path, '/', 1) <> save_work_order.brand_id::text then
      raise exception 'This photo belongs to another brand' using errcode = '42501';
    end if;
    perform private.require_photo(ordered.photo_path);
  end if;

  if ordered.cutter_id is distinct from cutter.id then
    ordered.fiscal_period_id := private.current_fiscal_period(save_work_order.brand_id);
    ordered.sequence_number := private.next_model_number(cutter.id);
  end if;
  ordered.short_code := coalesce(upper(private.clean_text(save_work_order.short_code)), fabric.short_code);
  ordered.code := private.model_code(cutter.initials, ordered.sequence_number, ordered.short_code);

  insert into public.work_orders as current_order (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, ordered_on,
    pattern_code, change_note, note, photo_path
  ) values (
    save_work_order.work_order_id,
    save_work_order.brand_id,
    ordered.fiscal_period_id,
    cutter.id,
    ordered.sequence_number,
    fabric.id,
    ordered.short_code,
    ordered.code,
    save_work_order.ordered_on,
    upper(private.clean_text(save_work_order.pattern_code)),
    private.clean_text(save_work_order.change_note),
    private.clean_text(save_work_order.note),
    ordered.photo_path
  )
  on conflict (id) do update set
    fiscal_period_id = excluded.fiscal_period_id,
    cutter_id = excluded.cutter_id,
    sequence_number = excluded.sequence_number,
    main_fabric_id = excluded.main_fabric_id,
    short_code = excluded.short_code,
    code = excluded.code,
    ordered_on = excluded.ordered_on,
    pattern_code = excluded.pattern_code,
    change_note = excluded.change_note,
    note = excluded.note,
    photo_path = excluded.photo_path;

  delete from public.work_order_sizes as chosen
  where chosen.work_order_id = save_work_order.work_order_id
    and chosen.size_id <> all (save_work_order.size_ids);
  insert into public.work_order_sizes (brand_id, work_order_id, size_id)
  select distinct save_work_order.brand_id, save_work_order.work_order_id, wanted.id
  from unnest(save_work_order.size_ids) as wanted (id)
  on conflict do nothing;

  delete from public.work_order_combinations as combined
  where combined.work_order_id = save_work_order.work_order_id
    and (combined.fabric_id = fabric.id or combined.fabric_id <> all (save_work_order.combination_fabric_ids));
  insert into public.work_order_combinations (brand_id, work_order_id, fabric_id)
  select distinct save_work_order.brand_id, save_work_order.work_order_id, wanted.id
  from unnest(save_work_order.combination_fabric_ids) as wanted (id)
  where wanted.id <> fabric.id
  on conflict do nothing;

  perform private.finish_draft(save_work_order.draft_id, save_work_order.editing_key);
  return ordered.code;
end
$$;

create function public.void_work_order(work_order_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.work_orders := private.lock_uncut_order(void_work_order.work_order_id);
  given_reason text := private.require_reason(void_work_order.reason);
begin
  update public.work_orders as current_order set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_order.id = ordered.id;
end
$$;

create function public.preview_work_order_code(
  brand_id uuid,
  cutter_id uuid,
  main_fabric_id uuid,
  short_code text default null,
  work_order_id uuid default null
) returns text
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(preview_work_order_code.brand_id, '{cutting,fabric_warehouse}');
  return (
    select private.model_code(
      cutters.initials,
      coalesce(
        (
          select orders.sequence_number from public.work_orders as orders
          where orders.id = preview_work_order_code.work_order_id and orders.cutter_id = cutters.id
        ),
        private.next_model_number(cutters.id)
      ),
      coalesce(upper(private.clean_text(preview_work_order_code.short_code)), fabrics.short_code)
    )
    from public.cutters
    join public.fabrics on fabrics.brand_id = cutters.brand_id
    where cutters.id = preview_work_order_code.cutter_id
      and cutters.brand_id = preview_work_order_code.brand_id
      and fabrics.id = preview_work_order_code.main_fabric_id
  );
end
$$;

create function public.list_pattern_codes(brand_id uuid) returns setof text
language sql stable set search_path = ''
as $$
  select orders.pattern_code from public.work_orders as orders
  where orders.brand_id = list_pattern_codes.brand_id
    and orders.pattern_code is not null
    and orders.voided_at is null
  group by orders.pattern_code
  order by max(orders.created_at) desc
  limit 200
$$;

create view private.work_order_details with (security_invoker = true) as
  select
    orders.*,
    cutters.name as cutter_name,
    concat_ws(' ', fabrics.vendor_code, fabrics.name) as main_fabric_name,
    cut.id as product_model_id,
    (case
      when orders.voided_at is not null then 'voided'
      when cut.id is not null then 'cut'
      else 'uncut'
    end)::public.work_order_status as status
  from public.work_orders as orders
  join public.cutters on cutters.id = orders.cutter_id
  join public.fabrics on fabrics.id = orders.main_fabric_id
  left join public.product_models as cut on cut.work_order_id = orders.id and cut.voided_at is null;

create function private.work_order_sizes(work_order_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(
    jsonb_agg(jsonb_build_object('id', sizes.id, 'name', sizes.name) order by sizes.sort_order, sizes.name), '[]'
  )
  from public.work_order_sizes as chosen
  join public.sizes on sizes.id = chosen.size_id
  where chosen.work_order_id = work_order_sizes.work_order_id
$$;

create function public.get_work_order(work_order_id uuid) returns table (
  id uuid,
  code text,
  period_name text,
  ordered_on date,
  status public.work_order_status,
  cutter_id uuid,
  cutter_name text,
  main_fabric_id uuid,
  main_fabric_name text,
  own_short_code text,
  combinations jsonb,
  sizes jsonb,
  pattern_code text,
  change_note text,
  note text,
  photo_path text,
  product_model_id uuid,
  created_at timestamptz,
  created_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  ordered private.work_order_details;
begin
  select * into ordered from private.work_order_details as details where details.id = get_work_order.work_order_id;
  if ordered.id is null then
    return;
  end if;
  perform private.require_brand(ordered.brand_id, '{cutting,fabric_warehouse,sewing}');

  return query select
    ordered.id,
    ordered.code,
    (select periods.name from public.fiscal_periods as periods where periods.id = ordered.fiscal_period_id),
    ordered.ordered_on,
    ordered.status,
    ordered.cutter_id,
    ordered.cutter_name,
    ordered.main_fabric_id,
    ordered.main_fabric_name,
    (
      select nullif(ordered.short_code, fabrics.short_code) from public.fabrics
      where fabrics.id = ordered.main_fabric_id
    ),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', fabrics.id, 'name', concat_ws(' ', fabrics.vendor_code, fabrics.name))
        order by fabrics.name, fabrics.vendor_code
      ), '[]')
      from public.work_order_combinations as combined
      join public.fabrics on fabrics.id = combined.fabric_id
      where combined.work_order_id = ordered.id
    ),
    private.work_order_sizes(ordered.id),
    ordered.pattern_code,
    ordered.change_note,
    ordered.note,
    ordered.photo_path,
    ordered.product_model_id,
    ordered.created_at,
    private.staff_name(ordered.created_by),
    ordered.voided_at,
    private.staff_name(ordered.voided_by),
    ordered.void_reason;
end
$$;

create function public.list_work_orders(
  brand_id uuid,
  search text default '',
  only_statuses public.work_order_status[] default '{}',
  only_cutter_ids uuid[] default '{}',
  only_fabric_ids uuid[] default '{}',
  only_size_ids uuid[] default '{}',
  only_changed boolean default null,
  ordered_from date default null,
  ordered_until date default null,
  sort public.work_order_sort default 'uncut_first',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  ordered_on date,
  cutter_name text,
  main_fabric_name text,
  pattern_code text,
  sizes jsonb,
  is_changed boolean,
  photo_path text,
  status public.work_order_status
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_work_orders.search);
begin
  perform private.require_brand(list_work_orders.brand_id, '{cutting,fabric_warehouse,sewing}');

  return query
  with sorted as (
    select
      details.*,
      case when sort = 'uncut_first' and details.status <> 'uncut' then 1 else 0 end as group_key,
      case when sort = 'code' then details.code else '' end as text_key,
      case sort when 'code' then 0 when 'oldest' then 1 else -1 end
        * extract(epoch from details.ordered_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from details.created_at) as time_key
    from private.work_order_details as details
    where details.brand_id = list_work_orders.brand_id
  )
  select
    sorted.id,
    sorted.code,
    sorted.ordered_on,
    sorted.cutter_name,
    sorted.main_fabric_name,
    sorted.pattern_code,
    private.work_order_sizes(sorted.id),
    sorted.change_note is not null,
    sorted.photo_path,
    sorted.status
  from sorted
  where (
      sorted.code ilike pattern
      or sorted.pattern_code ilike pattern
      or sorted.main_fabric_name ilike pattern
      or sorted.cutter_name ilike pattern
    )
    and case
      when cardinality(only_statuses) = 0 then sorted.status <> 'voided'
      else sorted.status = any (only_statuses)
    end
    and (cardinality(only_cutter_ids) = 0 or sorted.cutter_id = any (only_cutter_ids))
    and (cardinality(only_fabric_ids) = 0 or sorted.main_fabric_id = any (only_fabric_ids))
    and (
      cardinality(only_size_ids) = 0
      or exists (
        select from public.work_order_sizes as chosen
        where chosen.work_order_id = sorted.id and chosen.size_id = any (only_size_ids)
      )
    )
    and (only_changed is null or only_changed = (sorted.change_note is not null))
    and (ordered_from is null or sorted.ordered_on >= ordered_from)
    and (ordered_until is null or sorted.ordered_on <= ordered_until)
    and (
      after_id is null
      or (sorted.group_key, sorted.text_key, sorted.day_key, sorted.time_key, sorted.id) > (
        select last_seen.group_key, last_seen.text_key, last_seen.day_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.group_key, sorted.text_key, sorted.day_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.require_cut_colors(product_model_id uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  if exists (
    select from (
      select lots.fabric_colorway_id
      from public.fabric_usages as usages
      join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
      join public.product_models as models on models.id = usages.product_model_id and models.main_fabric_id = lots.fabric_id
      where usages.product_model_id = require_cut_colors.product_model_id
    ) as used
    full join (
      select results.fabric_colorway_id from public.cutting_results as results
      where results.product_model_id = require_cut_colors.product_model_id and results.quantity > 0
    ) as cut using (fabric_colorway_id)
    where used.fabric_colorway_id is null or cut.fabric_colorway_id is null
  ) then
    raise exception 'Every color of the main fabric needs its pieces' using errcode = 'CT004';
  end if;
end
$$;

drop function public.record_cutting(uuid, uuid, uuid, date, uuid, text, jsonb, jsonb, text, uuid, uuid);

create function public.record_cutting(
  product_model_id uuid,
  brand_id uuid,
  cutter_id uuid,
  cut_on date,
  main_fabric_id uuid,
  short_code text,
  usages jsonb,
  results jsonb,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null,
  work_order_id uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.work_orders;
  cutter public.cutters;
  model public.product_models;
begin
  perform private.require_brand(record_cutting.brand_id, '{cutting,fabric_warehouse}');

  if record_cutting.work_order_id is not null then
    ordered := private.lock_uncut_order(record_cutting.work_order_id);
    if (ordered.brand_id, ordered.cutter_id, ordered.main_fabric_id)
      is distinct from (record_cutting.brand_id, record_cutting.cutter_id, record_cutting.main_fabric_id)
    then
      raise exception 'The work order names another cutter or fabric' using errcode = 'WO005';
    end if;
  end if;

  select * into cutter from public.cutters
  where cutters.id = record_cutting.cutter_id and cutters.brand_id = record_cutting.brand_id
  for no key update;
  if cutter.id is null then
    raise exception 'This cutter belongs to another brand' using errcode = '42501';
  end if;

  perform private.lock_fabric_lots(record_cutting.usages);
  perform private.check_cutting(record_cutting.brand_id, record_cutting.cut_on, record_cutting.usages);

  if ordered.id is null then
    model.fiscal_period_id := private.current_fiscal_period(record_cutting.brand_id);
    model.sequence_number := private.next_model_number(cutter.id);
    model.short_code := upper(trim(record_cutting.short_code));
    model.code := private.model_code(cutter.initials, model.sequence_number, model.short_code);
  else
    model.fiscal_period_id := ordered.fiscal_period_id;
    model.sequence_number := ordered.sequence_number;
    model.short_code := ordered.short_code;
    model.code := ordered.code;
  end if;

  insert into public.product_models (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on, note,
    work_order_id, photo_path
  ) values (
    record_cutting.product_model_id,
    record_cutting.brand_id,
    model.fiscal_period_id,
    cutter.id,
    model.sequence_number,
    record_cutting.main_fabric_id,
    model.short_code,
    model.code,
    record_cutting.cut_on,
    private.clean_text(record_cutting.note),
    ordered.id,
    ordered.photo_path
  );

  insert into public.fabric_usages (brand_id, product_model_id, fabric_lot_id, quantity)
  select record_cutting.brand_id, record_cutting.product_model_id, split.lot_id, split.quantity
  from private.split_fabric_usages(record_cutting.brand_id, record_cutting.usages) as split
  where split.quantity > 0;

  insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
  select
    record_cutting.brand_id, record_cutting.product_model_id, cut.colorway_id, cut.size_id, cut.quantity
  from jsonb_to_recordset(record_cutting.results) as cut (colorway_id uuid, size_id uuid, quantity integer);

  perform private.require_cut_colors(record_cutting.product_model_id);
  perform private.finish_draft(record_cutting.draft_id, record_cutting.editing_key);
  return model.code;
end
$$;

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
  join public.product_models as models on models.id = items.product_model_id
  union all
  select id, name from public.reject_reasons
  union all
  select id, code from public.work_orders;

create or replace view private.searchable_records as
  select
    models.brand_id,
    'product'::public.search_kind as kind,
    models.id,
    null::text as code,
    models.code as title,
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = models.main_fabric_id) as detail,
    (
      select string_agg(distinct items.plain_color_name, ' ') from private.product_item_names as items
      where items.product_model_id = models.id
    ) as extra,
    models.cut_on as happened_on,
    (case
      when models.voided_at is not null then 'voided'
      when models.archived_at is not null then 'archived'
      else 'in_use'
    end)::public.search_state as state
  from public.product_models as models
  union all
  select
    models.brand_id, 'model_to_sew', models.id, null, models.code, null, null, models.cut_on, 'in_use'
  from public.product_models as models
  where models.voided_at is null
    and models.archived_at is null
    and exists (select from public.cutting_results as results where results.product_model_id = models.id)
  union all
  select
    cards.brand_id, 'sewing_card', cards.id, cards.number, concat_ws(' · ', models.code, sizes.name),
    coalesce(workers.name, workshops.name), coalesce(workers.code, workshops.code), cards.taken_on,
    (case when cards.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.sewing_cards as cards
  join public.product_models as models on models.id = cards.product_model_id
  join public.sizes on sizes.id = cards.size_id
  left join public.workers on workers.id = cards.worker_id
  left join public.sewing_workshops as workshops on workshops.id = cards.sewing_workshop_id
  union all
  select
    workers.brand_id, 'worker', workers.id, workers.code, workers.name, null, null, null,
    (case when workers.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.workers
  union all
  select
    workers.brand_id, 'cash_advance', workers.id, workers.code, workers.name, null, null, null,
    (case when workers.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.workers
  where exists (select from public.cash_advance_movements as movements where movements.worker_id = workers.id)
  union all
  select
    slips.brand_id, 'wage_payment', slips.id, slips.document_number, workers.name, null, workers.code, slips.pays_on,
    (case when slips.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.wage_payments as slips
  join public.workers on workers.id = slips.worker_id
  union all
  select
    fabrics.brand_id, 'fabric', fabrics.id, fabrics.short_code, concat_ws(' ', fabrics.vendor_code, fabrics.name),
    suppliers.name,
    (
      select string_agg(concat_ws(' ', fabrics.vendor_code || ' / ' || colorways.code, colors.name), ' ')
      from public.fabric_colorways as colorways
      join public.colors on colors.id = colorways.color_id
      where colorways.fabric_id = fabrics.id
    ),
    null,
    (case when fabrics.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.fabrics
  join public.suppliers on suppliers.id = fabrics.supplier_id
  union all
  select
    purchases.brand_id, 'fabric_purchase', purchases.id, purchases.document_number, suppliers.name, bought.names, bought.codes,
    purchases.purchased_on,
    (case when purchases.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.purchases
  join public.suppliers on suppliers.id = purchases.supplier_id
  cross join lateral (
    select
      string_agg(distinct concat_ws(' ', fabrics.vendor_code, fabrics.name), ', ') as names,
      string_agg(lots.code, ' ') as codes
    from public.fabric_lots as lots
    join public.fabrics on fabrics.id = lots.fabric_id
    where lots.purchase_id = purchases.id
  ) as bought
  where purchases.kind = 'fabric'
  union all
  select
    supplies.brand_id, 'supply', supplies.id, supplies.code, supplies.name, supply_types.name, null, null,
    (case when supplies.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.supplies
  join public.supply_types on supply_types.id = supplies.supply_type_id
  union all
  select
    purchases.brand_id, 'supply_purchase', purchases.id, purchases.document_number, suppliers.name,
    (
      select string_agg(distinct supplies.name, ', ') from public.supply_lots as lots
      join public.supplies on supplies.id = lots.supply_id
      where lots.purchase_id = purchases.id
    ),
    null, purchases.purchased_on,
    (case when purchases.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.purchases
  join public.suppliers on suppliers.id = purchases.supplier_id
  where purchases.kind = 'supply'
  union all
  select
    suppliers.brand_id, 'supplier', suppliers.id, null, suppliers.name, null, null, null,
    (case when suppliers.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.suppliers
  union all
  select
    notes.brand_id, 'delivery_note', notes.id, notes.document_number, destinations.name, origins.name,
    (
      select string_agg(distinct models.code, ' ') from public.delivery_note_items as lines
      join public.product_items as items on items.id = lines.product_item_id
      join public.product_models as models on models.id = items.product_model_id
      where lines.delivery_note_id = notes.id
    ),
    (notes.created_at at time zone 'Asia/Jakarta')::date,
    (case when notes.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.delivery_notes as notes
  join public.locations as origins on origins.id = notes.from_location_id
  join public.locations as destinations on destinations.id = notes.to_location_id
  union all
  select
    counts.brand_id, 'stock_count', counts.id, counts.document_number, locations.name, null, null,
    (counts.created_at at time zone 'Asia/Jakarta')::date,
    (case when counts.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.stock_counts as counts
  join public.locations on locations.id = counts.location_id
  union all
  select
    openings.brand_id, 'stock_opening', openings.id, null, models.code, locations.name, null,
    (openings.created_at at time zone 'Asia/Jakarta')::date,
    (case when openings.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.stock_openings as openings
  join public.product_models as models on models.id = openings.product_model_id
  join public.locations on locations.id = openings.location_id
  union all
  select
    brands.id, 'staff', staff.id, staff.username, coalesce(staff.full_name, staff.username), null, null, null,
    (case when staff.status = 'closed' then 'closed' else 'in_use' end)::public.search_state
  from public.staff
  join public.brands on brands.company_id = staff.company_id
  where staff.id in (select private.visible_staff_ids())
  union all
  select
    workshops.brand_id, 'sewing_workshop', workshops.id, workshops.code, workshops.name, null, null, null,
    (case when workshops.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.sewing_workshops as workshops
  union all
  select
    cutters.brand_id, 'cutter', cutters.id, cutters.initials, cutters.name, null, null, null,
    (case when cutters.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.cutters
  union all
  select
    locations.brand_id, 'location', locations.id, null, locations.name, locations.address, null, null,
    (case when locations.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.locations
  union all
  select
    sizes.brand_id, 'size', sizes.id, null, sizes.name, null, null, null,
    (case when sizes.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.sizes
  union all
  select
    accounts.brand_id, 'cash_account', accounts.id, null, accounts.name, null, null, null,
    (case when accounts.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.cash_accounts as accounts
  union all
  select
    reasons.brand_id, 'reject_reason', reasons.id, null, reasons.name, null, null, null,
    (case when reasons.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.reject_reasons as reasons
  union all
  select
    types.brand_id, 'fabric_type', types.id, null, types.name, null, null, null,
    (case when types.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.fabric_types as types
  union all
  select
    colors.brand_id, 'color', colors.id, null, colors.name, null, null, null,
    (case when colors.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.colors
  union all
  select
    types.brand_id, 'supply_type', types.id, null, types.name, null, null, null,
    (case when types.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.supply_types as types
  union all
  select
    orders.brand_id, 'work_order', orders.id, null, orders.code,
    concat_ws(' · ', orders.main_fabric_name, orders.cutter_name), orders.pattern_code, orders.ordered_on,
    (case when orders.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from private.work_order_details as orders;

create or replace function private.searchable_kinds(brand_id uuid) returns public.search_kind[]
language sql stable security definer set search_path = ''
as $$
  select array(
    select opened.kind
    from (values
      ('{cutting,fabric_warehouse,distribution,cashier,finishing,finance}'::public.staff_role[], '{product}'::public.search_kind[]),
      ('{cutting,fabric_warehouse,sewing}', '{work_order}'),
      ('{sewing,finance}', '{model_to_sew,sewing_card,worker,cash_advance,wage_payment}'),
      ('{fabric_warehouse,cutting,finance}', '{fabric,fabric_purchase}'),
      ('{finance}', '{supply,supply_purchase}'),
      ('{fabric_warehouse,finance}', '{supplier}'),
      ('{distribution,cashier,finishing,finance}', '{delivery_note,stock_count,stock_opening}'),
      ('{fabric_warehouse}', '{color}'),
      (
        '{}',
        '{staff,sewing_workshop,cutter,location,size,cash_account,reject_reason,fabric_type,supply_type}'
      )
    ) as access (roles, kinds)
    cross join unnest(access.kinds) as opened (kind)
    where searchable_kinds.brand_id in (select private.brand_ids_with_role(access.roles))
  )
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
  select 'incoming_delivery'::public.waiting_kind, count(*)::integer
  from public.delivery_notes as notes
  where notes.brand_id = my_waiting_work.brand_id
    and notes.received_at is null
    and notes.voided_at is null
    and private.awaits_deliveries(notes.brand_id, notes.to_location_id)
  having count(*) > 0
  union all
  select 'delivery_difference'::public.waiting_kind, count(distinct lines.delivery_note_id)::integer
  from public.delivery_note_items as lines
  where lines.brand_id = my_waiting_work.brand_id
    and lines.received_quantity <> lines.sent_quantity
    and lines.settlement is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
  union all
  select 'stock_count'::public.waiting_kind, count(*)::integer
  from public.stock_counts as counts
  where counts.brand_id = my_waiting_work.brand_id
    and counts.finished_at is null
    and counts.voided_at is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
  union all
  select 'deduction'::public.waiting_kind, count(*)::integer
  from public.deduction_proposals as proposals
  where proposals.brand_id = my_waiting_work.brand_id
    and proposals.decision = 'pending'
    and proposals.voided_at is null
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
  union all
  select 'unpaid_wage'::public.waiting_kind, late.amount
  from (
    select private.count_late_wages(my_waiting_work.brand_id) as amount
    where my_waiting_work.brand_id in (select private.brand_ids_with_role('{sewing}'))
  ) as late
  where late.amount > 0
  union all
  select 'password_request'::public.waiting_kind, count(*)::integer
  from private.answerable_password_requests(my_waiting_work.brand_id, '{waiting}')
  having count(*) > 0
  union all
  select 'uncut_work_order'::public.waiting_kind, count(*)::integer
  from public.work_orders as orders
  where orders.brand_id = my_waiting_work.brand_id
    and orders.voided_at is null
    and not exists (
      select from public.product_models as models
      where models.work_order_id = orders.id and models.voided_at is null
    )
    and orders.ordered_on <= (now() at time zone 'Asia/Jakarta')::date
    and my_waiting_work.brand_id in (select private.brand_ids_with_role('{cutting,fabric_warehouse}'))
  having count(*) > 0
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.save_work_order(
    uuid, uuid, uuid, date, uuid, uuid[], uuid[], text, text, text, text, text, uuid, uuid
  ),
  public.void_work_order(uuid, text),
  public.preview_work_order_code(uuid, uuid, uuid, text, uuid),
  public.list_pattern_codes(uuid),
  public.get_work_order(uuid),
  public.list_work_orders(
    uuid, text, public.work_order_status[], uuid[], uuid[], uuid[], boolean, date, date,
    public.work_order_sort, uuid, integer
  ),
  public.record_cutting(uuid, uuid, uuid, date, uuid, text, jsonb, jsonb, text, uuid, uuid, uuid)
to authenticated;
