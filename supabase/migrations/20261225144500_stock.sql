create table public.product_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null,
  fabric_colorway_id uuid references public.fabric_colorways (id),
  color_id uuid,
  size_id uuid not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (id, brand_id),
  constraint product_items_key unique nulls not distinct (product_model_id, size_id, fabric_colorway_id, color_id),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  foreign key (color_id, brand_id) references public.colors (id, brand_id),
  foreign key (size_id, brand_id) references public.sizes (id, brand_id),
  constraint product_items_color_check check (num_nonnulls(fabric_colorway_id, color_id) = 1)
);

create index product_items_brand_id_idx on public.product_items (brand_id);
create index product_items_product_model_id_idx on public.product_items (product_model_id, brand_id);
create index product_items_fabric_colorway_id_idx on public.product_items (fabric_colorway_id);
create index product_items_color_id_idx on public.product_items (color_id, brand_id);
create index product_items_size_id_idx on public.product_items (size_id, brand_id);
create index product_items_created_by_idx on public.product_items (created_by);

create type public.stock_source as enum ('production', 'opening_stock', 'stock_count', 'delivery_note');

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_item_id uuid not null,
  location_id uuid not null,
  quantity integer not null check (quantity <> 0),
  source_type public.stock_source not null,
  source_id uuid not null,
  document_number text,
  reversed_movement_id uuid unique,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (id, brand_id),
  foreign key (product_item_id, brand_id) references public.product_items (id, brand_id),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  foreign key (reversed_movement_id, brand_id) references public.stock_movements (id, brand_id)
);

create index stock_movements_brand_id_created_at_idx on public.stock_movements (brand_id, created_at desc);
create index stock_movements_product_item_id_idx
on public.stock_movements (product_item_id, brand_id, location_id) include (quantity);
create index stock_movements_location_id_idx on public.stock_movements (location_id, brand_id);
create index stock_movements_source_id_idx on public.stock_movements (source_id);
create index stock_movements_reversed_movement_id_idx on public.stock_movements (reversed_movement_id, brand_id);
create index stock_movements_created_by_idx on public.stock_movements (created_by);

create table public.stock_openings (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  location_id uuid not null,
  product_model_id uuid not null,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create unique index stock_openings_key on public.stock_openings (location_id, product_model_id)
where voided_at is null;
create index stock_openings_brand_id_created_at_idx on public.stock_openings (brand_id, created_at desc);
create index stock_openings_location_id_idx on public.stock_openings (location_id, brand_id);
create index stock_openings_product_model_id_idx on public.stock_openings (product_model_id, brand_id);
create index stock_openings_created_by_idx on public.stock_openings (created_by);
create index stock_openings_voided_by_idx on public.stock_openings (voided_by);

alter table public.product_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.stock_openings enable row level security;

grant select on public.product_items, public.stock_movements, public.stock_openings to authenticated;

create policy "staff read product items of their brands" on public.product_items for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "stock staff read stock movements of their brands" on public.stock_movements
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,cashier,finishing,finance}')));
create policy "stock staff read opening stock of their brands" on public.stock_openings
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,cashier,finishing,finance}')));

create trigger write_audit_log after insert or update or delete on public.product_items
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.stock_movements
for each row execute function private.write_audit_log('source_id');
create trigger write_audit_log after insert or update or delete on public.stock_openings
for each row execute function private.write_audit_log();

insert into private.draft_forms (form_name, roles) values
  ('past_model', '{}'),
  ('opening_stock', '{distribution}');

create function private.add_cut_item() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.product_items (brand_id, product_model_id, fabric_colorway_id, size_id)
  values (new.brand_id, new.product_model_id, new.fabric_colorway_id, new.size_id)
  on conflict do nothing;
  return null;
end
$$;

create trigger add_cut_item after insert on public.cutting_results
for each row execute function private.add_cut_item();

insert into public.product_items (brand_id, product_model_id, fabric_colorway_id, size_id, created_by)
select results.brand_id, results.product_model_id, results.fabric_colorway_id, results.size_id, results.created_by
from public.cutting_results as results;

create view private.stock_balances as
  select
    movements.brand_id,
    movements.product_item_id,
    movements.location_id,
    sum(movements.quantity)::integer as quantity,
    max(movements.created_at) as changed_at
  from public.stock_movements as movements
  group by movements.brand_id, movements.product_item_id, movements.location_id;

create view private.product_item_names as
  select
    items.id,
    items.brand_id,
    items.product_model_id,
    items.size_id,
    sizes.name as size_name,
    sizes.sort_order as size_order,
    colors.id as color_id,
    concat_ws(' · ', colorways.code, colors.name) as color_name,
    colors.name as plain_color_name,
    row(length(colorways.code), colorways.code, colors.name, items.fabric_colorway_id)::text as color_order
  from public.product_items as items
  join public.sizes on sizes.id = items.size_id
  left join public.fabric_colorways as colorways on colorways.id = items.fabric_colorway_id
  join public.colors on colors.id = coalesce(colorways.color_id, items.color_id);

create view private.stock_sets as
  select
    items.brand_id,
    items.product_model_id,
    places.location_id,
    items.size_id,
    min(coalesce(balances.quantity, 0)) as set_count,
    max(coalesce(balances.quantity, 0)) as largest,
    sum(coalesce(balances.quantity, 0))::integer as quantity
  from (
    select distinct stocked.brand_id, stocked.product_model_id, movements.location_id
    from public.stock_movements as movements
    join public.product_items as stocked on stocked.id = movements.product_item_id
  ) as places
  join public.product_items as items
    on items.product_model_id = places.product_model_id and items.brand_id = places.brand_id
  left join private.stock_balances as balances
    on balances.product_item_id = items.id
    and balances.location_id = places.location_id
    and balances.brand_id = items.brand_id
  group by items.brand_id, items.product_model_id, places.location_id, items.size_id;

create function private.is_stocked(product_model_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.stock_movements as movements
    join public.product_items as items on items.id = movements.product_item_id
    where items.product_model_id = is_stocked.product_model_id
      and movements.reversed_movement_id is null
      and not exists (
        select from public.stock_movements as reversals where reversals.reversed_movement_id = movements.id
      )
  )
$$;

create function private.keep_stocked_model() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if private.is_stocked(new.id) then
    raise exception 'Goods of this model are in the stock records' using errcode = 'ST004';
  end if;
  return new;
end
$$;

create trigger keep_stocked_model before update of voided_at on public.product_models
for each row when (old.voided_at is null and new.voided_at is not null)
execute function private.keep_stocked_model();

create function private.keep_stocked_location() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from private.stock_balances as balances
    where balances.location_id = new.id and balances.quantity <> 0
  ) then
    raise exception 'This location still holds stock' using errcode = 'ST006';
  end if;
  return new;
end
$$;

create trigger keep_stocked_location before update of kind, archived_at on public.locations
for each row when (
  (old.archived_at is null and new.archived_at is not null)
  or (old.kind <> 'fabric_warehouse' and new.kind = 'fabric_warehouse')
) execute function private.keep_stocked_location();

create function private.require_stock_location(brand_id uuid, location_id uuid) returns void
language plpgsql stable set search_path = ''
as $$
declare
  place public.locations;
begin
  select * into place from public.locations
  where locations.id = require_stock_location.location_id
    and locations.brand_id = require_stock_location.brand_id;

  if place.id is null then
    raise exception 'This location belongs to another brand' using errcode = '42501';
  end if;
  if place.kind = 'fabric_warehouse' or place.archived_at is not null then
    raise exception 'This location holds no finished goods' using errcode = 'ST007';
  end if;
end
$$;

create function private.lock_product_items(item_ids uuid[]) returns void
language plpgsql set search_path = ''
as $$
begin
  perform from public.product_items as items
  where items.id = any (lock_product_items.item_ids)
  order by items.id
  for no key update;
end
$$;

create function private.add_stock_movements(
  brand_id uuid,
  source_type public.stock_source,
  source_id uuid,
  document_number text,
  lines jsonb
) returns void
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
declare
  item_ids uuid[];
begin
  item_ids := array(
    select distinct line.product_item_id
    from jsonb_to_recordset(add_stock_movements.lines) as line (product_item_id uuid)
  );
  perform private.lock_product_items(item_ids);

  insert into public.stock_movements (
    brand_id, product_item_id, location_id, quantity, source_type, source_id, document_number
  )
  select
    add_stock_movements.brand_id,
    line.product_item_id,
    line.location_id,
    sum(line.quantity),
    add_stock_movements.source_type,
    add_stock_movements.source_id,
    add_stock_movements.document_number
  from jsonb_to_recordset(add_stock_movements.lines)
    as line (product_item_id uuid, location_id uuid, quantity integer)
  group by line.product_item_id, line.location_id
  having sum(line.quantity) <> 0;

  if exists (
    select from private.stock_balances as balances
    where balances.product_item_id = any (item_ids) and balances.quantity < 0
  ) then
    raise exception 'There is not enough stock' using errcode = 'ST001';
  end if;
end
$$;

create function private.reverse_stock_movements(
  source_type public.stock_source,
  source_id uuid
) returns void
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
declare
  item_ids uuid[];
begin
  item_ids := array(
    select distinct movements.product_item_id from public.stock_movements as movements
    where movements.source_type = reverse_stock_movements.source_type
      and movements.source_id = reverse_stock_movements.source_id
  );
  perform private.lock_product_items(item_ids);

  insert into public.stock_movements (
    brand_id, product_item_id, location_id, quantity,
    source_type, source_id, document_number, reversed_movement_id
  )
  select
    movements.brand_id, movements.product_item_id, movements.location_id, -movements.quantity,
    movements.source_type, movements.source_id, movements.document_number, movements.id
  from public.stock_movements as movements
  where movements.source_type = reverse_stock_movements.source_type
    and movements.source_id = reverse_stock_movements.source_id
    and movements.reversed_movement_id is null
    and not exists (
      select from public.stock_movements as reversals where reversals.reversed_movement_id = movements.id
    );

  if exists (
    select from private.stock_balances as balances
    where balances.product_item_id = any (item_ids) and balances.quantity < 0
  ) then
    raise exception 'Some of these goods have already left' using errcode = 'ST002';
  end if;
end
$$;

create function private.lock_kept_model(brand_id uuid, product_model_id uuid) returns public.product_models
language plpgsql set search_path = ''
as $$
declare
  model public.product_models;
begin
  select * into model from public.product_models
  where product_models.id = lock_kept_model.product_model_id
    and product_models.brand_id = lock_kept_model.brand_id
  for share;

  if model.id is null then
    raise exception 'This model belongs to another brand' using errcode = '42501';
  end if;
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;
  return model;
end
$$;

create function private.stock_lines(
  product_model_id uuid,
  location_id uuid,
  pieces jsonb
) returns jsonb
language plpgsql stable set search_path = ''
as $$
declare
  lines jsonb;
begin
  if jsonb_array_length(stock_lines.pieces) = 0 then
    raise exception 'Stock needs pieces' using errcode = 'ST005';
  end if;
  if exists (
    select from jsonb_to_recordset(stock_lines.pieces) as piece (quantity integer)
    where piece.quantity is null or piece.quantity <= 0
  ) then
    raise exception 'Every line needs a quantity' using errcode = 'ST005';
  end if;

  select jsonb_agg(jsonb_build_object(
    'product_item_id', items.id,
    'location_id', stock_lines.location_id,
    'quantity', piece.quantity
  )) into lines
  from jsonb_to_recordset(stock_lines.pieces)
    as piece (colorway_id uuid, color_id uuid, size_id uuid, quantity integer)
  join public.product_items as items
    on items.product_model_id = stock_lines.product_model_id
    and items.size_id = piece.size_id
    and items.fabric_colorway_id is not distinct from piece.colorway_id
    and items.color_id is not distinct from piece.color_id;

  if coalesce(jsonb_array_length(lines), 0) <> jsonb_array_length(stock_lines.pieces) then
    raise exception 'This model has no such color and size' using errcode = 'ST003';
  end if;
  return lines;
end
$$;

create function private.receive_finished_goods(
  brand_id uuid,
  location_id uuid,
  product_model_id uuid,
  pieces jsonb,
  source_id uuid,
  document_number text default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  perform private.require_stock_location(receive_finished_goods.brand_id, receive_finished_goods.location_id);
  perform private.lock_kept_model(receive_finished_goods.brand_id, receive_finished_goods.product_model_id);
  perform private.add_stock_movements(
    receive_finished_goods.brand_id,
    'production',
    receive_finished_goods.source_id,
    receive_finished_goods.document_number,
    private.stock_lines(
      receive_finished_goods.product_model_id, receive_finished_goods.location_id, receive_finished_goods.pieces
    )
  );
end
$$;

create function public.record_past_model(
  product_model_id uuid,
  brand_id uuid,
  cutter_id uuid,
  sequence_number integer,
  main_fabric_id uuid,
  cut_on date,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  cutter public.cutters;
  fabric public.fabrics;
  new_code text;
begin
  perform private.require_brand(record_past_model.brand_id, '{}');

  select * into cutter from public.cutters
  where cutters.id = record_past_model.cutter_id and cutters.brand_id = record_past_model.brand_id
  for no key update;
  select * into fabric from public.fabrics
  where fabrics.id = record_past_model.main_fabric_id and fabrics.brand_id = record_past_model.brand_id;
  if cutter.id is null or fabric.id is null then
    raise exception 'This cutter or fabric belongs to another brand' using errcode = '42501';
  end if;
  if record_past_model.cut_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A cut cannot be in the future' using errcode = 'CT002';
  end if;

  insert into public.product_models (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on, note
  ) values (
    record_past_model.product_model_id,
    record_past_model.brand_id,
    private.current_fiscal_period(record_past_model.brand_id),
    cutter.id,
    record_past_model.sequence_number,
    fabric.id,
    fabric.short_code,
    private.model_code(cutter.initials, record_past_model.sequence_number, fabric.short_code),
    record_past_model.cut_on,
    private.clean_text(record_past_model.note)
  )
  returning product_models.code into new_code;

  perform private.finish_draft(record_past_model.draft_id, record_past_model.editing_key);
  return new_code;
end
$$;

create function public.record_opening_stock(
  stock_opening_id uuid,
  brand_id uuid,
  location_id uuid,
  product_model_id uuid,
  pieces jsonb,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_brand(record_opening_stock.brand_id, '{distribution}');
  perform private.require_stock_location(record_opening_stock.brand_id, record_opening_stock.location_id);
  perform private.lock_kept_model(record_opening_stock.brand_id, record_opening_stock.product_model_id);

  insert into public.stock_openings (id, brand_id, location_id, product_model_id, note)
  values (
    record_opening_stock.stock_opening_id,
    record_opening_stock.brand_id,
    record_opening_stock.location_id,
    record_opening_stock.product_model_id,
    private.clean_text(record_opening_stock.note)
  );

  if not exists (
    select from public.cutting_results as results
    where results.product_model_id = record_opening_stock.product_model_id
  ) then
    insert into public.product_items (brand_id, product_model_id, color_id, size_id)
    select record_opening_stock.brand_id, record_opening_stock.product_model_id, piece.color_id, piece.size_id
    from jsonb_to_recordset(record_opening_stock.pieces) as piece (color_id uuid, size_id uuid)
    where piece.color_id is not null
    on conflict do nothing;
  end if;

  perform private.add_stock_movements(
    record_opening_stock.brand_id,
    'opening_stock',
    record_opening_stock.stock_opening_id,
    null,
    private.stock_lines(
      record_opening_stock.product_model_id, record_opening_stock.location_id, record_opening_stock.pieces
    )
  );
  perform private.finish_draft(record_opening_stock.draft_id, record_opening_stock.editing_key);
end
$$;

create function public.void_opening_stock(stock_opening_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  opening public.stock_openings;
  given_reason text;
begin
  select * into opening from public.stock_openings
  where stock_openings.id = void_opening_stock.stock_opening_id
  for update;

  perform private.require_brand(opening.brand_id, '{distribution}');
  if opening.voided_at is not null then
    raise exception 'This opening stock was already voided' using errcode = 'ST008';
  end if;
  given_reason := private.require_void(
    opening.brand_id, opening.created_by, opening.created_at, void_opening_stock.reason
  );

  perform private.reverse_stock_movements('opening_stock', opening.id);
  update public.stock_openings as current_opening set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_opening.id = opening.id;
end
$$;

create function private.period_label(product_model_id uuid) returns text
language sql stable set search_path = ''
as $$
  select right(periods.name, 2)
  from public.product_models as models
  join public.fiscal_periods as periods on periods.id = models.fiscal_period_id
  where models.id = period_label.product_model_id
    and exists (
      select from public.product_models as twins
      where twins.brand_id = models.brand_id
        and twins.code = models.code
        and twins.fiscal_period_id <> models.fiscal_period_id
        and twins.voided_at is null
    )
$$;

create type public.stock_sort as enum ('code', 'quantity', 'newest');

create function public.list_stock(
  brand_id uuid,
  search text default '',
  only_location_ids uuid[] default '{}',
  only_size_ids uuid[] default '{}',
  only_color_ids uuid[] default '{}',
  only_levels public.stock_level[] default '{}',
  sort public.stock_sort default 'code',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  period_label text,
  main_fabric_name text,
  quantity integer,
  set_count integer,
  changed_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_stock.search);
begin
  perform private.require_brand(list_stock.brand_id, '{distribution,cashier,finishing,finance}');

  return query
  with stocked as (
    select
      items.product_model_id,
      sum(balances.quantity)::integer as quantity,
      max(balances.changed_at) as changed_at,
      bool_or(items.plain_color_name ilike pattern) as has_color
    from private.stock_balances as balances
    join private.product_item_names as items on items.id = balances.product_item_id
    where balances.brand_id = list_stock.brand_id
      and (cardinality(only_location_ids) = 0 or balances.location_id = any (only_location_ids))
      and (cardinality(only_size_ids) = 0 or items.size_id = any (only_size_ids))
      and (cardinality(only_color_ids) = 0 or items.color_id = any (only_color_ids))
    group by items.product_model_id
  ), complete as (
    select sets.product_model_id, sum(sets.set_count)::integer as set_count
    from private.stock_sets as sets
    where sets.brand_id = list_stock.brand_id
      and (cardinality(only_location_ids) = 0 or sets.location_id = any (only_location_ids))
      and (cardinality(only_size_ids) = 0 or sets.size_id = any (only_size_ids))
    group by sets.product_model_id
  ), sorted as (
    select
      stocked.*,
      models.code,
      models.main_fabric_id,
      case sort
        when 'quantity' then -stocked.quantity
        when 'newest' then -extract(epoch from stocked.changed_at)
        else 0
      end as number_key
    from stocked
    join public.product_models as models on models.id = stocked.product_model_id
    where (models.code ilike pattern or stocked.has_color)
      and case
        when cardinality(only_levels) = 0 then stocked.quantity > 0
        else (case when stocked.quantity > 0 then 'in_stock' else 'used_up' end)::public.stock_level = any (only_levels)
      end
  )
  select
    sorted.product_model_id,
    sorted.code,
    private.period_label(sorted.product_model_id),
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = sorted.main_fabric_id),
    sorted.quantity,
    coalesce(complete.set_count, 0),
    sorted.changed_at
  from sorted
  left join complete on complete.product_model_id = sorted.product_model_id
  where after_id is null
    or (sorted.number_key, sorted.code, sorted.product_model_id) > (
      select last_seen.number_key, last_seen.code, last_seen.product_model_id
      from sorted as last_seen where last_seen.product_model_id = after_id
    )
  order by sorted.number_key, sorted.code, sorted.product_model_id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.stock_places(product_model_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  with colors as (
    select
      sets.location_id,
      sets.size_id,
      jsonb_agg(
        jsonb_build_object(
          'id', items.id,
          'name', items.color_name,
          'quantity', coalesce(balances.quantity, 0),
          'is_missing', sets.largest > sets.set_count and coalesce(balances.quantity, 0) = sets.set_count
        )
        order by items.color_order
      ) as colors
    from private.stock_sets as sets
    join private.product_item_names as items
      on items.product_model_id = sets.product_model_id and items.size_id = sets.size_id
    left join private.stock_balances as balances
      on balances.product_item_id = items.id and balances.location_id = sets.location_id
    where sets.product_model_id = stock_places.product_model_id
    group by sets.location_id, sets.size_id
  )
  select coalesce(jsonb_agg(place.value order by place.kind, place.name), '[]')
  from (
    select
      locations.kind,
      locations.name,
      jsonb_build_object(
        'id', locations.id,
        'name', locations.name,
        'quantity', sum(sets.quantity),
        'set_count', sum(sets.set_count),
        'sizes', jsonb_agg(
          jsonb_build_object(
            'id', sizes.id,
            'name', sizes.name,
            'quantity', sets.quantity,
            'set_count', sets.set_count,
            'colors', colors.colors
          )
          order by sizes.sort_order, sizes.name
        ) filter (where sets.quantity > 0)
      ) as value
    from private.stock_sets as sets
    join colors on colors.location_id = sets.location_id and colors.size_id = sets.size_id
    join public.sizes on sizes.id = sets.size_id
    join public.locations on locations.id = sets.location_id
    where sets.product_model_id = stock_places.product_model_id
    group by locations.id
    having sum(sets.quantity) > 0
  ) as place
$$;

create function public.get_product_stock(product_model_id uuid) returns table (
  id uuid,
  code text,
  period_name text,
  main_fabric_name text,
  quantity integer,
  set_count integer,
  places jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  model public.product_models;
begin
  select * into model from public.product_models where product_models.id = get_product_stock.product_model_id;
  if model.id is null then
    return;
  end if;
  perform private.require_brand(model.brand_id, '{distribution,cashier,finishing,finance}');

  return query select
    model.id,
    model.code,
    (select periods.name from public.fiscal_periods as periods where periods.id = model.fiscal_period_id),
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = model.main_fabric_id),
    (
      select coalesce(sum(sets.quantity), 0)::integer from private.stock_sets as sets
      where sets.product_model_id = model.id
    ),
    (
      select coalesce(sum(sets.set_count), 0)::integer from private.stock_sets as sets
      where sets.product_model_id = model.id
    ),
    private.stock_places(model.id);
end
$$;

create function public.list_model_items(product_model_id uuid, location_id uuid default null) returns table (
  id uuid,
  colorway_id uuid,
  color_id uuid,
  color_name text,
  size_id uuid,
  size_name text,
  quantity integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(
    (select models.brand_id from public.product_models as models where models.id = list_model_items.product_model_id),
    '{distribution,cashier,finishing,finance}'
  );

  return query
  select
    items.id,
    items.fabric_colorway_id,
    items.color_id,
    names.color_name,
    items.size_id,
    names.size_name,
    coalesce((
      select sum(balances.quantity)::integer from private.stock_balances as balances
      where balances.product_item_id = items.id
        and (list_model_items.location_id is null or balances.location_id = list_model_items.location_id)
    ), 0)
  from public.product_items as items
  join private.product_item_names as names on names.id = items.id
  where items.product_model_id = list_model_items.product_model_id
  order by names.color_order, names.size_order, names.size_name;
end
$$;

create function private.movement_lines(movement_ids uuid[]) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object('name', colors.name, 'quantity', colors.quantity, 'sizes', colors.sizes)
    order by colors.color_order
  ), '[]')
  from (
    select
      items.color_name as name,
      items.color_order,
      sum(movements.quantity) as quantity,
      jsonb_agg(
        jsonb_build_object('id', items.size_id, 'name', items.size_name, 'quantity', movements.quantity)
        order by items.size_order, items.size_name
      ) as sizes
    from public.stock_movements as movements
    join private.product_item_names as items on items.id = movements.product_item_id
    where movements.id = any (movement_lines.movement_ids)
    group by items.color_name, items.color_order
  ) as colors
$$;

create function public.list_stock_movements(
  brand_id uuid,
  search text default '',
  only_location_ids uuid[] default '{}',
  only_sources public.stock_source[] default '{}',
  moved_from date default null,
  moved_until date default null,
  only_product_model_id uuid default null,
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  product_model_id uuid,
  model_code text,
  period_label text,
  location_name text,
  source_type public.stock_source,
  source_id uuid,
  document_number text,
  is_reversal boolean,
  quantity integer,
  moved_at timestamptz,
  created_by_name text,
  lines jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_stock_movements.search);
begin
  perform private.require_brand(list_stock_movements.brand_id, '{distribution,cashier,finishing,finance}');

  return query
  with events as (
    select
      array_agg(movements.id order by movements.id) as movement_ids,
      items.product_model_id,
      movements.location_id,
      movements.source_type,
      movements.source_id,
      movements.document_number,
      movements.reversed_movement_id is not null as is_reversal,
      sum(movements.quantity)::integer as quantity,
      movements.created_at,
      movements.created_by
    from public.stock_movements as movements
    join public.product_items as items on items.id = movements.product_item_id
    where movements.brand_id = list_stock_movements.brand_id
      and (cardinality(only_location_ids) = 0 or movements.location_id = any (only_location_ids))
      and (cardinality(only_sources) = 0 or movements.source_type = any (only_sources))
      and (only_product_model_id is null or items.product_model_id = only_product_model_id)
      and (moved_from is null or movements.created_at >= moved_from::timestamp at time zone 'Asia/Jakarta')
      and (moved_until is null or movements.created_at < (moved_until + 1)::timestamp at time zone 'Asia/Jakarta')
    group by
      items.product_model_id, movements.location_id, movements.source_type, movements.source_id,
      movements.document_number, movements.reversed_movement_id is not null, movements.created_at, movements.created_by
  ), shown as (
    select events.*, events.movement_ids[1] as id, models.code
    from events
    join public.product_models as models on models.id = events.product_model_id
    where models.code ilike pattern or events.document_number ilike pattern
  )
  select
    shown.id,
    shown.product_model_id,
    shown.code,
    private.period_label(shown.product_model_id),
    (select locations.name from public.locations where locations.id = shown.location_id),
    shown.source_type,
    shown.source_id,
    shown.document_number,
    shown.is_reversal,
    shown.quantity,
    shown.created_at,
    private.staff_name(shown.created_by),
    private.movement_lines(shown.movement_ids)
  from shown
  where after_id is null
    or (shown.created_at, shown.id) < (
      select last_seen.created_at, last_seen.id from public.stock_movements as last_seen where last_seen.id = after_id
    )
  order by shown.created_at desc, shown.id desc
  limit least(greatest(page_size, 1), 100);
end
$$;

create type public.transaction_status as enum ('recorded', 'voided');

create function private.opening_movement_ids(stock_opening_id uuid) returns uuid[]
language sql stable set search_path = ''
as $$
  select array(
    select movements.id from public.stock_movements as movements
    where movements.source_type = 'opening_stock'
      and movements.source_id = opening_movement_ids.stock_opening_id
      and movements.reversed_movement_id is null
  )
$$;

create function public.list_opening_stock(
  brand_id uuid,
  search text default '',
  only_location_ids uuid[] default '{}',
  only_statuses public.transaction_status[] default '{}',
  recorded_from date default null,
  recorded_until date default null,
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  model_code text,
  period_label text,
  location_name text,
  quantity integer,
  created_at timestamptz,
  created_by_name text,
  status public.transaction_status
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_opening_stock.search);
begin
  perform private.require_brand(list_opening_stock.brand_id, '{distribution,cashier,finishing,finance}');

  return query
  with shown as (
    select
      openings.*,
      models.code,
      (case when openings.voided_at is null then 'recorded' else 'voided' end)::public.transaction_status as status
    from public.stock_openings as openings
    join public.product_models as models on models.id = openings.product_model_id
    where openings.brand_id = list_opening_stock.brand_id and models.code ilike pattern
  )
  select
    shown.id,
    shown.code,
    private.period_label(shown.product_model_id),
    (select locations.name from public.locations where locations.id = shown.location_id),
    (
      select sum(movements.quantity)::integer from public.stock_movements as movements
      where movements.id = any (private.opening_movement_ids(shown.id))
    ),
    shown.created_at,
    private.staff_name(shown.created_by),
    shown.status
  from shown
  where (cardinality(only_location_ids) = 0 or shown.location_id = any (only_location_ids))
    and case
      when cardinality(only_statuses) = 0 then shown.status = 'recorded'
      else shown.status = any (only_statuses)
    end
    and (recorded_from is null or shown.created_at >= recorded_from::timestamp at time zone 'Asia/Jakarta')
    and (recorded_until is null or shown.created_at < (recorded_until + 1)::timestamp at time zone 'Asia/Jakarta')
    and (
      after_id is null
      or (shown.created_at, shown.id) < (
        select last_seen.created_at, last_seen.id from public.stock_openings as last_seen where last_seen.id = after_id
      )
    )
  order by shown.created_at desc, shown.id desc
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.get_opening_stock(stock_opening_id uuid) returns table (
  id uuid,
  product_model_id uuid,
  model_code text,
  period_name text,
  location_name text,
  quantity integer,
  note text,
  created_at timestamptz,
  created_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_void boolean,
  own_void_until timestamptz,
  lines jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  opening public.stock_openings;
  movement_ids uuid[];
begin
  select * into opening from public.stock_openings where stock_openings.id = get_opening_stock.stock_opening_id;
  if opening.id is null then
    return;
  end if;
  perform private.require_brand(opening.brand_id, '{distribution,cashier,finishing,finance}');
  movement_ids := private.opening_movement_ids(opening.id);

  return query select
    opening.id,
    opening.product_model_id,
    models.code,
    periods.name,
    (select locations.name from public.locations where locations.id = opening.location_id),
    (
      select sum(movements.quantity)::integer from public.stock_movements as movements
      where movements.id = any (movement_ids)
    ),
    opening.note,
    opening.created_at,
    private.staff_name(opening.created_by),
    opening.voided_at,
    private.staff_name(opening.voided_by),
    opening.void_reason,
    opening.voided_at is null
      and opening.brand_id in (select private.brand_ids_with_role('{distribution}'))
      and (
        private.own_void_until(opening.created_by, opening.created_at) is not null
        or private.holds_permission(opening.brand_id, 'void_transaction')
      ),
    case when opening.voided_at is null then private.own_void_until(opening.created_by, opening.created_at) end,
    private.movement_lines(movement_ids)
  from public.product_models as models
  join public.fiscal_periods as periods on periods.id = models.fiscal_period_id
  where models.id = opening.product_model_id;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.record_past_model(uuid, uuid, uuid, integer, uuid, date, text, uuid, uuid),
  public.record_opening_stock(uuid, uuid, uuid, uuid, jsonb, text, uuid, uuid),
  public.void_opening_stock(uuid, text),
  public.list_stock(
    uuid, text, uuid[], uuid[], uuid[], public.stock_level[], public.stock_sort, uuid, integer
  ),
  public.get_product_stock(uuid),
  public.list_model_items(uuid, uuid),
  public.list_stock_movements(
    uuid, text, uuid[], public.stock_source[], date, date, uuid, uuid, integer
  ),
  public.list_opening_stock(
    uuid, text, uuid[], public.transaction_status[], date, date, uuid, integer
  ),
  public.get_opening_stock(uuid)
to authenticated;
