create table public.fabric_types (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 50),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id)
);

create table public.colors (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 50),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id)
);

create table public.supply_types (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 50),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id)
);

create unique index fabric_types_brand_id_name_key on public.fabric_types (brand_id, lower(name))
where archived_at is null;
create unique index colors_brand_id_name_key on public.colors (brand_id, lower(name))
where archived_at is null;
create unique index supply_types_brand_id_name_key on public.supply_types (brand_id, lower(name))
where archived_at is null;
create index fabric_types_brand_id_idx on public.fabric_types (brand_id);
create index colors_brand_id_idx on public.colors (brand_id);
create index supply_types_brand_id_idx on public.supply_types (brand_id);
create index fabric_types_created_by_idx on public.fabric_types (created_by);
create index colors_created_by_idx on public.colors (created_by);
create index supply_types_created_by_idx on public.supply_types (created_by);

create type public.fabric_unit as enum ('yard', 'panel');

create table public.fabrics (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  supplier_id uuid not null,
  fabric_type_id uuid not null,
  vendor_code text check (length(trim(vendor_code)) between 1 and 50),
  name text not null check (length(trim(name)) between 1 and 100),
  short_code text not null check (short_code ~ '^[A-Z]{3}$'),
  unit public.fabric_unit not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id),
  constraint fabrics_short_code_key unique (brand_id, short_code),
  foreign key (supplier_id, brand_id) references public.suppliers (id, brand_id),
  foreign key (fabric_type_id, brand_id) references public.fabric_types (id, brand_id)
);

create unique index fabrics_vendor_code_key on public.fabrics (brand_id, supplier_id, lower(vendor_code))
where archived_at is null;
create index fabrics_supplier_id_idx on public.fabrics (supplier_id, brand_id);
create index fabrics_fabric_type_id_idx on public.fabrics (fabric_type_id, brand_id);
create index fabrics_created_by_idx on public.fabrics (created_by);

create table public.fabric_colorways (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  fabric_id uuid not null,
  color_id uuid not null,
  code text check (length(trim(code)) between 1 and 20),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, fabric_id),
  foreign key (fabric_id, brand_id) references public.fabrics (id, brand_id),
  foreign key (color_id, brand_id) references public.colors (id, brand_id)
);

create unique index fabric_colorways_code_key on public.fabric_colorways (fabric_id, lower(code))
where archived_at is null;
create unique index fabric_colorways_color_key on public.fabric_colorways (fabric_id, color_id)
where code is null and archived_at is null;
create index fabric_colorways_brand_id_idx on public.fabric_colorways (brand_id);
create index fabric_colorways_fabric_id_idx on public.fabric_colorways (fabric_id, brand_id);
create index fabric_colorways_color_id_idx on public.fabric_colorways (color_id, brand_id);
create index fabric_colorways_created_by_idx on public.fabric_colorways (created_by);

alter table public.fabric_types enable row level security;
alter table public.colors enable row level security;
alter table public.supply_types enable row level security;
alter table public.fabrics enable row level security;
alter table public.fabric_colorways enable row level security;

grant select, insert (id, brand_id, name), update (name, archived_at)
on public.fabric_types, public.colors, public.supply_types to authenticated;
grant select,
  insert (id, brand_id, supplier_id, fabric_type_id, vendor_code, name, short_code, unit),
  update (supplier_id, fabric_type_id, vendor_code, name, short_code, unit, archived_at)
on public.fabrics to authenticated;
grant select,
  insert (id, brand_id, fabric_id, color_id, code, archived_at),
  update (color_id, code, archived_at)
on public.fabric_colorways to authenticated;

create policy "staff read fabric types of their brands" on public.fabric_types for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "managers add fabric types to their brands" on public.fabric_types for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));
create policy "managers edit fabric types of their brands" on public.fabric_types for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));

create policy "staff read colors of their brands" on public.colors for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "the fabric warehouse adds colors to their brands" on public.colors for insert to authenticated
with check (brand_id in (select private.brand_ids_with_role('{fabric_warehouse}')));
create policy "the fabric warehouse edits colors of their brands" on public.colors for update to authenticated
using (brand_id in (select private.brand_ids_with_role('{fabric_warehouse}')))
with check (brand_id in (select private.brand_ids_with_role('{fabric_warehouse}')));

create policy "staff read supply types of their brands" on public.supply_types for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "managers add supply types to their brands" on public.supply_types for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));
create policy "managers edit supply types of their brands" on public.supply_types for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));

create policy "fabric staff read fabrics of their brands" on public.fabrics for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{fabric_warehouse,cutting,finance}')));
create policy "the fabric warehouse adds fabrics to their brands" on public.fabrics for insert to authenticated
with check (brand_id in (select private.brand_ids_with_role('{fabric_warehouse}')));
create policy "the fabric warehouse edits fabrics of their brands" on public.fabrics for update to authenticated
using (brand_id in (select private.brand_ids_with_role('{fabric_warehouse}')))
with check (brand_id in (select private.brand_ids_with_role('{fabric_warehouse}')));

create policy "fabric staff read colorways of their brands" on public.fabric_colorways for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{fabric_warehouse,cutting,finance}')));
create policy "the fabric warehouse adds colorways to their brands" on public.fabric_colorways for insert to authenticated
with check (brand_id in (select private.brand_ids_with_role('{fabric_warehouse}')));
create policy "the fabric warehouse edits colorways of their brands" on public.fabric_colorways for update to authenticated
using (brand_id in (select private.brand_ids_with_role('{fabric_warehouse}')))
with check (brand_id in (select private.brand_ids_with_role('{fabric_warehouse}')));

create trigger write_audit_log after insert or update or delete on public.fabric_types
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.colors
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.supply_types
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.fabrics
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.fabric_colorways
for each row execute function private.write_audit_log('fabric_id');

insert into public.fabric_types (brand_id, name)
select brands.id, fabric_type.name
from public.brands
cross join unnest(array['Motif', 'Polos', 'Puring', 'Brukat', 'Lainnya']) as fabric_type (name);

insert into public.supply_types (brand_id, name)
select brands.id, supply_type.name
from public.brands
cross join unnest(array['Benang', 'Jarum', 'Kancing', 'Label', 'Plastik packing', 'Lainnya']) as supply_type (name);

insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, 'purchase', 'BL' from public.brands
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id and taken.prefix = 'BL'
);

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
  join public.colors on colors.id = colorways.color_id;

insert into private.draft_forms (form_name, roles) values
  ('fabric_type', '{}'),
  ('supply_type', '{}'),
  ('color', '{fabric_warehouse}'),
  ('fabric', '{fabric_warehouse}');

create type public.name_list as enum ('fabric_types', 'colors', 'supply_types');
create type public.name_sort as enum ('name', 'newest');

create function public.list_names(
  list public.name_list,
  brand_id uuid,
  search text default '',
  only_statuses public.master_status[] default '{}',
  sort public.name_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  archived_at timestamptz
)
language plpgsql stable security invoker set search_path = ''
as $$
begin
  return query execute format(
    $query$
      with sorted as (
        select
          entries.*,
          case when $4 = 'newest' then -extract(epoch from entries.created_at) else 0 end as number_key,
          lower(entries.name) as text_key
        from public.%I as entries
        where entries.brand_id = $1
      )
      select sorted.id, sorted.name, sorted.archived_at
      from sorted
      where sorted.name ilike private.search_pattern($2)
        and private.has_status(sorted.archived_at, $3)
        and (
          $5 is null
          or (sorted.number_key, sorted.text_key, sorted.id) > (
            select last_seen.number_key, last_seen.text_key, last_seen.id
            from sorted as last_seen where last_seen.id = $5
          )
        )
      order by sorted.number_key, sorted.text_key, sorted.id
      limit least(greatest($6, 1), 100)
    $query$,
    list_names.list
  )
  using
    list_names.brand_id,
    list_names.search,
    list_names.only_statuses,
    list_names.sort,
    list_names.after_id,
    list_names.page_size;
end
$$;

create function public.save_name(
  list public.name_list,
  name_id uuid,
  brand_id uuid,
  name text,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  execute format(
    'insert into public.%I (id, brand_id, name) values ($1, $2, $3) on conflict (id) do update set name = excluded.name',
    save_name.list
  )
  using save_name.name_id, save_name.brand_id, trim(save_name.name);

  perform private.finish_draft(save_name.draft_id, save_name.editing_key);
end
$$;

create function public.set_name_archived(
  list public.name_list,
  name_id uuid,
  archived boolean
) returns void
language plpgsql set search_path = ''
as $$
declare
  changed integer;
begin
  execute format(
    'update public.%I as entry set archived_at = case when $2 then coalesce(entry.archived_at, now()) end where entry.id = $1',
    set_name_archived.list
  )
  using set_name_archived.name_id, set_name_archived.archived;
  get diagnostics changed = row_count;
  perform private.require_change(changed > 0);
end
$$;

create function public.suggest_short_code(brand_id uuid, name text) returns text
language sql stable security invoker set search_path = ''
as $$
  with letters as (
    select letter, place, letter = any ('{A,E,I,O,U}') as is_vowel
    from regexp_split_to_table(
      left(regexp_replace(upper(suggest_short_code.name), '[^A-Z]', '', 'g'), 20), ''
    ) with ordinality as letters (letter, place)
  )
  select first.letter || second.letter || third.letter
  from letters as first
  join letters as second on second.place > first.place
  join letters as third on third.place > second.place
  where first.place = 1
    and not exists (
      select from public.fabrics
      where fabrics.brand_id = suggest_short_code.brand_id
        and fabrics.short_code = first.letter || second.letter || third.letter
    )
  order by second.is_vowel::integer + third.is_vowel::integer, second.place, third.place
  limit 1
$$;

create function public.save_fabric(
  fabric_id uuid,
  brand_id uuid,
  supplier_id uuid,
  fabric_type_id uuid,
  vendor_code text,
  name text,
  short_code text,
  unit public.fabric_unit,
  colorways jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  if jsonb_array_length(save_fabric.colorways) = 0 then
    raise exception 'A fabric needs a color' using errcode = 'FB002';
  end if;

  insert into public.fabrics (
    id, brand_id, supplier_id, fabric_type_id, vendor_code, name, short_code, unit
  ) values (
    save_fabric.fabric_id,
    save_fabric.brand_id,
    save_fabric.supplier_id,
    save_fabric.fabric_type_id,
    private.clean_text(save_fabric.vendor_code),
    trim(save_fabric.name),
    upper(trim(save_fabric.short_code)),
    save_fabric.unit
  )
  on conflict (id) do update set
    supplier_id = excluded.supplier_id,
    fabric_type_id = excluded.fabric_type_id,
    vendor_code = excluded.vendor_code,
    name = excluded.name,
    short_code = excluded.short_code,
    unit = excluded.unit;

  insert into public.fabric_colorways as current_colorway (
    id, brand_id, fabric_id, color_id, code, archived_at
  )
  select
    wanted.id,
    save_fabric.brand_id,
    save_fabric.fabric_id,
    wanted.color_id,
    private.clean_text(wanted.code),
    case when wanted.archived then now() end
  from jsonb_to_recordset(save_fabric.colorways) as wanted (
    id uuid, color_id uuid, code text, archived boolean
  )
  order by wanted.archived desc nulls last
  on conflict (id) do update set
    color_id = excluded.color_id,
    code = excluded.code,
    archived_at = case
      when excluded.archived_at is not null then coalesce(current_colorway.archived_at, excluded.archived_at)
    end
  where current_colorway.fabric_id = save_fabric.fabric_id;

  perform private.finish_draft(save_fabric.draft_id, save_fabric.editing_key);
end
$$;

create function public.set_fabric_archived(fabric_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.fabrics as current_fabric
  set archived_at = case when archived then coalesce(current_fabric.archived_at, now()) end
  where current_fabric.id = set_fabric_archived.fabric_id;
  perform private.require_change(found);
end
$$;

grant execute on function
  public.list_names(public.name_list, uuid, text, public.master_status[], public.name_sort, uuid, integer),
  public.save_name(public.name_list, uuid, uuid, text, uuid, uuid),
  public.set_name_archived(public.name_list, uuid, boolean),
  public.suggest_short_code(uuid, text),
  public.save_fabric(uuid, uuid, uuid, uuid, text, text, text, public.fabric_unit, jsonb, uuid, uuid),
  public.set_fabric_archived(uuid, boolean)
to authenticated;
