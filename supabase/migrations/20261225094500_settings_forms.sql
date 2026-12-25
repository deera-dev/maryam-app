alter table public.document_prefixes
  drop constraint document_prefixes_brand_id_prefix_key,
  add constraint document_prefixes_brand_id_prefix_key unique (brand_id, prefix) deferrable initially immediate;

create function private.require_change(happened boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  if not happened then
    raise exception 'This row is closed' using errcode = '42501';
  end if;
end
$$;

create function private.clean_text(value text) returns text
language sql immutable set search_path = ''
as $$ select nullif(trim(value), '') $$;

create function public.save_brand_settings(
  brand_id uuid,
  name text,
  primary_color text,
  address text,
  whatsapp_number text,
  document_footer text,
  session_timeout_minutes integer,
  prefixes jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.brands set name = trim(save_brand_settings.name)
  where brands.id = save_brand_settings.brand_id;
  perform private.require_change(found);

  update public.brand_settings as settings set
    primary_color = lower(save_brand_settings.primary_color),
    address = private.clean_text(save_brand_settings.address),
    whatsapp_number = private.clean_text(
      regexp_replace(
        regexp_replace(save_brand_settings.whatsapp_number, '[^0-9]', '', 'g'),
        '^0', '62'
      )
    ),
    document_footer = private.clean_text(save_brand_settings.document_footer),
    session_timeout_minutes = save_brand_settings.session_timeout_minutes
  where settings.brand_id = save_brand_settings.brand_id;
  perform private.require_change(found);

  update public.document_prefixes as current_prefix
  set prefix = upper(trim(chosen.value))
  from jsonb_each_text(save_brand_settings.prefixes) as chosen
  where current_prefix.brand_id = save_brand_settings.brand_id
    and current_prefix.document_type::text = chosen.key;

  perform private.finish_draft(save_brand_settings.draft_id, save_brand_settings.editing_key);
end
$$;

create function public.save_location(
  location_id uuid,
  brand_id uuid,
  name text,
  kind public.location_kind,
  address text,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.locations as current_location (id, brand_id, name, kind, address)
  values (
    save_location.location_id,
    save_location.brand_id,
    trim(save_location.name),
    save_location.kind,
    private.clean_text(save_location.address)
  )
  on conflict (id) do update
  set name = excluded.name, kind = excluded.kind, address = excluded.address;

  perform private.finish_draft(save_location.draft_id, save_location.editing_key);
end
$$;

create function public.set_location_archived(location_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.locations as current_location
  set archived_at = case when archived then coalesce(current_location.archived_at, now()) end
  where current_location.id = set_location_archived.location_id;
  perform private.require_change(found);
end
$$;

create function public.save_size(
  size_id uuid,
  brand_id uuid,
  name text,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.sizes as current_size (id, brand_id, name, sort_order)
  values (
    save_size.size_id,
    save_size.brand_id,
    trim(save_size.name),
    (
      select coalesce(max(others.sort_order), 0) + 1
      from public.sizes as others
      where others.brand_id = save_size.brand_id
    )
  )
  on conflict (id) do update set name = excluded.name;

  perform private.finish_draft(save_size.draft_id, save_size.editing_key);
end
$$;

create function public.set_size_archived(size_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.sizes as current_size
  set archived_at = case when archived then coalesce(current_size.archived_at, now()) end
  where current_size.id = set_size_archived.size_id;
  perform private.require_change(found);
end
$$;

create function public.order_sizes(brand_id uuid, size_ids uuid[]) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.sizes as current_size set sort_order = wanted.place
  from unnest(order_sizes.size_ids) with ordinality as wanted (id, place)
  where current_size.id = wanted.id and current_size.brand_id = order_sizes.brand_id;
  perform private.require_change(found);
end
$$;

create function public.save_profile(
  full_name text,
  phone text,
  birth_date date default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.staff set
    full_name = private.clean_text(save_profile.full_name),
    phone = private.clean_text(save_profile.phone),
    birth_date = save_profile.birth_date
  where staff.id = (select private.current_staff_id());
  perform private.require_change(found);

  perform private.finish_draft(save_profile.draft_id, save_profile.editing_key);
end
$$;

revoke execute on function private.require_change(boolean), private.clean_text(text) from public, anon;
grant execute on function private.require_change(boolean), private.clean_text(text) to authenticated;
grant execute on function
  public.save_brand_settings(uuid, text, text, text, text, text, integer, jsonb, uuid, uuid),
  public.save_location(uuid, uuid, text, public.location_kind, text, uuid, uuid),
  public.set_location_archived(uuid, boolean),
  public.save_size(uuid, uuid, text, uuid, uuid),
  public.set_size_archived(uuid, boolean),
  public.order_sizes(uuid, uuid[]),
  public.save_profile(text, text, date, uuid, uuid)
to authenticated;
