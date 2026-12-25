create type public.master_status as enum ('in_use', 'archived');
create type public.location_sort as enum ('name', 'newest', 'oldest');
create type public.size_sort as enum ('place', 'name');

create function private.has_status(archived_at timestamptz, only_statuses public.master_status[]) returns boolean
language sql immutable set search_path = ''
as $$
  select case
    when cardinality(only_statuses) = 0 then archived_at is null
    else (case when archived_at is null then 'in_use' else 'archived' end)::public.master_status = any (only_statuses)
  end
$$;

revoke execute on function private.has_status(timestamptz, public.master_status[]) from public, anon;
grant execute on function private.has_status(timestamptz, public.master_status[]) to authenticated;

create function public.list_locations(
  brand_id uuid,
  search text default '',
  only_kinds public.location_kind[] default '{}',
  only_statuses public.master_status[] default '{}',
  sort public.location_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  kind public.location_kind,
  address text,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      locations.*,
      case when sort = 'name' then lower(locations.name) else '' end as text_key,
      case sort
        when 'newest' then -extract(epoch from locations.created_at)
        when 'oldest' then extract(epoch from locations.created_at)
        else 0
      end as number_key
    from public.locations
    where locations.brand_id = list_locations.brand_id
  )
  select sorted.id, sorted.name, sorted.kind, sorted.address, sorted.archived_at
  from sorted
  where (
      sorted.name ilike private.search_pattern(list_locations.search)
      or sorted.address ilike private.search_pattern(list_locations.search)
    )
    and (cardinality(only_kinds) = 0 or sorted.kind = any (only_kinds))
    and private.has_status(sorted.archived_at, only_statuses)
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

create function public.list_sizes(
  brand_id uuid,
  search text default '',
  only_statuses public.master_status[] default '{}',
  sort public.size_sort default 'place',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      sizes.*,
      case when sort = 'name' then lower(sizes.name) else '' end as text_key,
      case when sort = 'place' then sizes.sort_order else 0 end as number_key
    from public.sizes
    where sizes.brand_id = list_sizes.brand_id
  )
  select sorted.id, sorted.name, sorted.archived_at
  from sorted
  where sorted.name ilike private.search_pattern(list_sizes.search)
    and private.has_status(sorted.archived_at, only_statuses)
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

grant execute on function
  public.list_locations(uuid, text, public.location_kind[], public.master_status[], public.location_sort, uuid, integer),
  public.list_sizes(uuid, text, public.master_status[], public.size_sort, uuid, integer)
to authenticated;

drop trigger write_audit_log on public.brand_settings;
create trigger write_audit_log after insert or update or delete on public.brand_settings
for each row execute function private.write_audit_log('brand_id');

drop trigger write_audit_log on public.document_prefixes;
create trigger write_audit_log after insert or update or delete on public.document_prefixes
for each row execute function private.write_audit_log('brand_id');
