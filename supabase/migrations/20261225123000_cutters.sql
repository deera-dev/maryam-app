create table public.cutters (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 100),
  initials text not null check (initials ~ '^[A-Z]{1,2}$'),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id),
  constraint cutters_initials_key unique (brand_id, initials)
);

create unique index cutters_name_key on public.cutters (brand_id, lower(name))
where archived_at is null;
create index cutters_created_by_idx on public.cutters (created_by);

alter table public.cutters enable row level security;

grant select, insert (id, brand_id, name, initials), update (name, initials, archived_at)
on public.cutters to authenticated;

create policy "staff read cutters of their brands" on public.cutters for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "managers add cutters to their brands" on public.cutters for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));
create policy "managers edit cutters of their brands" on public.cutters for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));

create trigger write_audit_log after insert or update or delete on public.cutters
for each row execute function private.write_audit_log();

insert into private.draft_forms (form_name, roles) values ('cutter', '{}');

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
  select id, name from public.cutters;

create function public.suggest_initials(brand_id uuid, name text) returns text
language sql stable security invoker set search_path = ''
as $$
  with letters as (
    select letter, place
    from regexp_split_to_table(
      regexp_replace(upper(suggest_initials.name), '[^A-Z]', '', 'g'), ''
    ) with ordinality as letters (letter, place)
    where letter <> ''
  ), options as (
    select first.letter || case when next.place > 1 then next.letter else '' end as initials, next.place
    from letters as first
    join letters as next on next.place >= first.place
    where first.place = 1
  )
  select options.initials
  from options
  where not exists (
    select from public.cutters
    where cutters.brand_id = suggest_initials.brand_id
      and cutters.initials = options.initials
  )
  order by options.place
  limit 1
$$;

create function public.save_cutter(
  cutter_id uuid,
  brand_id uuid,
  name text,
  initials text,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.cutters (id, brand_id, name, initials)
  values (
    save_cutter.cutter_id,
    save_cutter.brand_id,
    trim(save_cutter.name),
    upper(trim(save_cutter.initials))
  )
  on conflict (id) do update set name = excluded.name, initials = excluded.initials;

  perform private.finish_draft(save_cutter.draft_id, save_cutter.editing_key);
end
$$;

create function public.set_cutter_archived(cutter_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.cutters as current_cutter
  set archived_at = case when archived then coalesce(current_cutter.archived_at, now()) end
  where current_cutter.id = set_cutter_archived.cutter_id;
  perform private.require_change(found);
end
$$;

create function public.list_cutters(
  brand_id uuid,
  search text default '',
  only_statuses public.master_status[] default '{}',
  sort public.name_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  initials text,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      cutters.*,
      case when sort = 'newest' then -extract(epoch from cutters.created_at) else 0 end as number_key,
      lower(cutters.name) as text_key
    from public.cutters
    where cutters.brand_id = list_cutters.brand_id
  )
  select sorted.id, sorted.name, sorted.initials, sorted.archived_at
  from sorted
  where (
      sorted.name ilike private.search_pattern(list_cutters.search)
      or sorted.initials ilike private.search_pattern(list_cutters.search)
    )
    and private.has_status(sorted.archived_at, only_statuses)
    and (
      after_id is null
      or (sorted.number_key, sorted.text_key, sorted.id) > (
        select last_seen.number_key, last_seen.text_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.text_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

grant execute on function
  public.suggest_initials(uuid, text),
  public.save_cutter(uuid, uuid, text, text, uuid, uuid),
  public.set_cutter_archived(uuid, boolean),
  public.list_cutters(uuid, text, public.master_status[], public.name_sort, uuid, integer)
to authenticated;
