create table private.draft_forms (
  form_name text primary key check (form_name ~ '^[a-z][a-z0-9_]{1,59}$'),
  roles public.staff_role[] not null default '{}',
  is_personal boolean not null default false,
  secret_fields jsonb not null default '{}' check (jsonb_typeof(secret_fields) = 'object')
);

alter table private.draft_forms enable row level security;

insert into private.draft_forms (form_name, is_personal) values
  ('brand_settings', false),
  ('location', false),
  ('size', false),
  ('profile', true);

create table public.form_drafts (
  id uuid primary key,
  brand_id uuid not null references public.brands (id),
  form_name text not null references private.draft_forms (form_name),
  record_id uuid,
  content jsonb not null check (jsonb_typeof(content) = 'object' and pg_column_size(content) <= 100000),
  original jsonb check (jsonb_typeof(original) = 'object' and pg_column_size(original) <= 100000),
  session_content jsonb not null default '{}',
  started_by uuid not null references public.staff (id),
  last_edited_by uuid not null references public.staff (id),
  editing_by uuid references public.staff (id),
  editing_key uuid,
  editing_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(editing_by, editing_key, editing_at) in (0, 3))
);

create unique index form_drafts_record_key on public.form_drafts (brand_id, form_name, record_id)
where record_id is not null;
create index form_drafts_brand_id_updated_at_idx on public.form_drafts (brand_id, updated_at desc);
create index form_drafts_form_name_idx on public.form_drafts (form_name);
create index form_drafts_started_by_idx on public.form_drafts (started_by);
create index form_drafts_last_edited_by_idx on public.form_drafts (last_edited_by);
create index form_drafts_editing_by_idx on public.form_drafts (editing_by);

alter table public.form_drafts enable row level security;

create function private.holds_permission(
  brand_id uuid,
  permission public.staff_permission
) returns boolean
language sql stable security definer set search_path = ''
as $$
  select holds_permission.brand_id in (select private.owned_brand_ids()) or exists (
    select from public.staff_permissions as granted
    where granted.staff_id = (select private.current_staff_id())
      and granted.brand_id = holds_permission.brand_id
      and granted.permission = holds_permission.permission
  )
$$;

create function private.can_open_draft(brand_id uuid, form_name text, record_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from private.draft_forms as forms
    where forms.form_name = can_open_draft.form_name
      and case
        when forms.is_personal then
          can_open_draft.record_id is not distinct from (select private.current_staff_id())
          and can_open_draft.brand_id in (select private.accessible_brand_ids())
        else
          can_open_draft.brand_id in (select private.managed_brand_ids())
          or exists (
            select from public.staff_brand_roles as roles
            where roles.staff_id = (select private.current_staff_id())
              and roles.brand_id = can_open_draft.brand_id
              and roles.role = any (forms.roles)
          )
      end
  )
$$;

create function private.require_draft_access(brand_id uuid, form_name text, record_id uuid) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not private.can_open_draft(brand_id, form_name, record_id) then
    raise exception 'Drafts of this form are closed' using errcode = '42501';
  end if;
end
$$;

create function private.hidden_draft_fields(brand_id uuid, form_name text) returns text[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg(secret.key), '{}')
  from private.draft_forms as forms
  cross join jsonb_each_text(forms.secret_fields) as secret
  where forms.form_name = hidden_draft_fields.form_name
    and not private.holds_permission(
      hidden_draft_fields.brand_id,
      secret.value::public.staff_permission
    )
$$;

create function private.merge_draft_content(
  incoming jsonb,
  existing jsonb,
  hidden_fields text[]
) returns jsonb
language sql immutable set search_path = ''
as $$
  select (incoming - hidden_fields) || coalesce(
    (
      select jsonb_object_agg(field.key, field.value)
      from jsonb_each(existing) as field
      where field.key = any (hidden_fields)
    ),
    '{}'
  )
$$;

create function private.changed_fields(before_content jsonb, after_content jsonb, side jsonb) returns jsonb
language sql immutable set search_path = ''
as $$
  select jsonb_object_agg(field, side -> field)
  from (
    select jsonb_object_keys(before_content)
    union
    select jsonb_object_keys(after_content)
  ) as fields (field)
  where before_content -> field is distinct from after_content -> field
$$;

create function private.is_draft_free(editing_at timestamptz) returns boolean
language sql stable set search_path = ''
as $$ select editing_at is null or editing_at < now() - interval '2 minutes' $$;

create function private.add_draft_entry(
  draft public.form_drafts,
  action public.audit_action,
  staff_id uuid,
  before_data jsonb,
  after_data jsonb,
  reason text default null,
  occurred_at timestamptz default now()
) returns void
language sql security definer set search_path = ''
as $$
  insert into public.audit_log (
    company_id,
    brand_id,
    table_name,
    record_id,
    action,
    before_data,
    after_data,
    staff_id,
    occurred_at,
    device,
    app_version,
    reason
  )
  select
    brands.company_id,
    brands.id,
    'form_drafts',
    draft.id,
    add_draft_entry.action,
    add_draft_entry.before_data,
    add_draft_entry.after_data,
    add_draft_entry.staff_id,
    add_draft_entry.occurred_at,
    case when add_draft_entry.staff_id = private.current_staff_id() then private.request_header('x-device') end,
    case when add_draft_entry.staff_id = private.current_staff_id() then private.request_header('x-app-version') end,
    add_draft_entry.reason
  from public.brands
  where brands.id = draft.brand_id
$$;

create function private.write_draft_log() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  last_content jsonb;
begin
  if tg_op = 'INSERT' then
    perform private.add_draft_entry(
      new, 'create', new.started_by, null,
      jsonb_build_object('form_name', new.form_name, 'record_id', new.record_id)
    );
    return null;
  end if;

  if tg_op = 'UPDATE' and old.editing_key is not distinct from new.editing_key then
    return null;
  end if;

  if old.editing_key is not null then
    last_content := old.content;
    if tg_op = 'UPDATE' and new.editing_key is null then
      last_content := new.content;
    end if;
    if last_content <> old.session_content then
      perform private.add_draft_entry(
        old, 'update', old.editing_by,
        private.changed_fields(old.session_content, last_content, old.session_content),
        private.changed_fields(old.session_content, last_content, last_content),
        occurred_at => case when private.is_draft_free(old.editing_at) then old.editing_at else now() end
      );
    end if;
  end if;

  if tg_op = 'DELETE' then
    perform private.add_draft_entry(
      old, 'delete', private.current_staff_id(), old.content, null,
      nullif(current_setting('app.draft_ending', true), '')
    );
  elsif new.editing_key is not null and new.editing_by <> old.last_edited_by then
    perform private.add_draft_entry(
      new, 'update', new.editing_by,
      jsonb_build_object(
        'editing_by',
        case when not private.is_draft_free(old.editing_at) then old.editing_by end
      ),
      jsonb_build_object('editing_by', new.editing_by)
    );
  end if;

  return null;
end
$$;

create trigger write_draft_log after insert or update or delete on public.form_drafts
for each row execute function private.write_draft_log();

create function private.remove_expired_drafts(brand_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform set_config('app.draft_ending', 'expired', true);
  delete from public.form_drafts as drafts
  where drafts.brand_id = remove_expired_drafts.brand_id
    and greatest(drafts.updated_at, drafts.editing_at) < now() - interval '14 days';
  perform set_config('app.draft_ending', '', true);
end
$$;

create function private.end_draft(draft_id uuid, editing_key uuid, ending text) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  draft public.form_drafts;
begin
  select * into draft from public.form_drafts where id = end_draft.draft_id for update;

  if draft.id is null or not private.can_open_draft(draft.brand_id, draft.form_name, draft.record_id) then
    return 'gone';
  end if;
  if draft.editing_key is distinct from end_draft.editing_key
    or draft.editing_by is distinct from private.current_staff_id() then
    return 'taken';
  end if;

  perform set_config('app.draft_ending', end_draft.ending, true);
  delete from public.form_drafts where id = draft.id;
  perform set_config('app.draft_ending', '', true);
  return end_draft.ending;
end
$$;

create function private.finish_draft(draft_id uuid, editing_key uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  outcome text;
begin
  if finish_draft.draft_id is null then
    return;
  end if;

  outcome := private.end_draft(finish_draft.draft_id, finish_draft.editing_key, 'saved');
  if outcome = 'taken' then
    raise exception 'Someone else is filling in this draft' using errcode = 'DR001';
  elsif outcome = 'gone' then
    raise exception 'This draft was already saved or discarded' using errcode = 'DR002';
  end if;
end
$$;

create function public.start_draft(
  draft_id uuid,
  brand_id uuid,
  form_name text,
  editing_key uuid,
  content jsonb,
  record_id uuid default null,
  original jsonb default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  staff_id uuid := private.current_staff_id();
  hidden_fields text[];
begin
  perform private.require_draft_access(brand_id, form_name, record_id);
  hidden_fields := private.hidden_draft_fields(brand_id, form_name);

  insert into public.form_drafts (
    id, brand_id, form_name, record_id, content, original,
    started_by, last_edited_by, editing_by, editing_key, editing_at
  ) values (
    start_draft.draft_id,
    start_draft.brand_id,
    start_draft.form_name,
    start_draft.record_id,
    start_draft.content - hidden_fields,
    start_draft.original - hidden_fields,
    staff_id, staff_id, staff_id, start_draft.editing_key, now()
  )
  on conflict do nothing;

  if found then
    return 'saved';
  end if;
  return case
    when public.save_draft(start_draft.draft_id, start_draft.editing_key, start_draft.content) = 'saved'
    then 'saved'
    else 'taken'
  end;
end
$$;

create function public.save_draft(
  draft_id uuid,
  editing_key uuid,
  content jsonb default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  draft public.form_drafts;
  next_content jsonb;
begin
  select * into draft from public.form_drafts where id = save_draft.draft_id for update;

  if draft.id is null or not private.can_open_draft(draft.brand_id, draft.form_name, draft.record_id) then
    return 'gone';
  end if;
  if draft.editing_key is distinct from save_draft.editing_key
    or draft.editing_by is distinct from private.current_staff_id() then
    return 'taken';
  end if;

  next_content := coalesce(
    private.merge_draft_content(
      save_draft.content,
      draft.content,
      private.hidden_draft_fields(draft.brand_id, draft.form_name)
    ),
    draft.content
  );

  update public.form_drafts as drafts set
    content = next_content,
    last_edited_by = case when next_content = draft.content then drafts.last_edited_by else drafts.editing_by end,
    updated_at = case when next_content = draft.content then drafts.updated_at else now() end,
    editing_at = now()
  where drafts.id = draft.id;
  return 'saved';
end
$$;

create function public.leave_draft(
  draft_id uuid,
  editing_key uuid,
  content jsonb default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  outcome text := public.save_draft(leave_draft.draft_id, leave_draft.editing_key, leave_draft.content);
begin
  if outcome = 'saved' then
    update public.form_drafts as drafts
    set editing_by = null, editing_key = null, editing_at = null
    where drafts.id = leave_draft.draft_id;
  end if;
  return outcome;
end
$$;

create function public.discard_draft(draft_id uuid, editing_key uuid) returns text
language sql security definer set search_path = ''
as $$ select private.end_draft(discard_draft.draft_id, discard_draft.editing_key, 'discarded') $$;

create function public.open_draft(
  brand_id uuid,
  form_name text,
  editing_key uuid,
  record_id uuid default null,
  draft_id uuid default null,
  mode text default 'edit'
) returns table (
  id uuid,
  content jsonb,
  original jsonb,
  updated_at timestamptz,
  started_by_name text,
  last_edited_by_name text,
  editing_by_name text,
  is_own_session boolean,
  can_edit boolean
)
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := private.current_staff_id();
  draft public.form_drafts;
  hidden_fields text[];
begin
  if mode is null or mode not in ('edit', 'watch', 'take_over') then
    raise exception 'Unknown mode %', mode using errcode = '22023';
  end if;
  perform private.require_draft_access(brand_id, form_name, record_id);
  perform private.remove_expired_drafts(brand_id);

  select drafts.* into draft
  from public.form_drafts as drafts
  where drafts.brand_id = open_draft.brand_id
    and drafts.form_name = open_draft.form_name
    and drafts.record_id is not distinct from open_draft.record_id
    and case
      when open_draft.draft_id is not null then drafts.id = open_draft.draft_id
      when open_draft.record_id is not null then true
      else me in (drafts.started_by, drafts.last_edited_by)
        and (drafts.editing_by = me or private.is_draft_free(drafts.editing_at))
    end
  order by drafts.last_edited_by = me desc, drafts.updated_at desc
  limit 1
  for update;

  if draft.id is null then
    return;
  end if;

  if draft.editing_key is distinct from open_draft.editing_key and (
    mode = 'take_over'
    or mode = 'edit' and (draft.editing_by = me or private.is_draft_free(draft.editing_at))
  ) then
    update public.form_drafts as drafts set
      editing_by = me,
      editing_key = open_draft.editing_key,
      editing_at = now(),
      session_content = drafts.content
    where drafts.id = draft.id
    returning drafts.* into draft;
  end if;

  hidden_fields := private.hidden_draft_fields(brand_id, form_name);
  return query select
    draft.id,
    draft.content - hidden_fields,
    draft.original - hidden_fields,
    draft.updated_at,
    private.staff_name(draft.started_by),
    private.staff_name(draft.last_edited_by),
    case when not private.is_draft_free(draft.editing_at) then private.staff_name(draft.editing_by) end,
    draft.editing_by is not distinct from me,
    draft.editing_key is not distinct from open_draft.editing_key;
end
$$;

create function private.staff_name(staff_id uuid) returns text
language sql stable security definer set search_path = ''
as $$ select coalesce(full_name, username) from public.staff where id = staff_name.staff_id $$;

create function public.list_drafts(brand_id uuid, only_form text default null) returns table (
  id uuid,
  form_name text,
  record_id uuid,
  started_by_name text,
  last_edited_by_name text,
  editing_by_name text,
  is_own boolean,
  updated_at timestamptz
)
language plpgsql security definer set search_path = ''
as $$
begin
  if brand_id is null or brand_id not in (select private.accessible_brand_ids()) then
    raise exception 'This brand is closed' using errcode = '42501';
  end if;
  perform private.remove_expired_drafts(brand_id);

  return query
  select
    drafts.id,
    drafts.form_name,
    drafts.record_id,
    private.staff_name(drafts.started_by),
    private.staff_name(drafts.last_edited_by),
    case when not private.is_draft_free(drafts.editing_at) then private.staff_name(drafts.editing_by) end,
    private.current_staff_id() in (drafts.started_by, drafts.last_edited_by),
    drafts.updated_at
  from public.form_drafts as drafts
  where drafts.brand_id = list_drafts.brand_id
    and (list_drafts.only_form is null or drafts.form_name = list_drafts.only_form)
    and private.can_open_draft(drafts.brand_id, drafts.form_name, drafts.record_id)
  order by drafts.updated_at desc;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.finish_draft(uuid, uuid) to authenticated;
grant execute on function public.start_draft(uuid, uuid, text, uuid, jsonb, uuid, jsonb) to authenticated;
grant execute on function public.save_draft(uuid, uuid, jsonb) to authenticated;
grant execute on function public.leave_draft(uuid, uuid, jsonb) to authenticated;
grant execute on function public.discard_draft(uuid, uuid) to authenticated;
grant execute on function public.open_draft(uuid, text, uuid, uuid, uuid, text) to authenticated;
grant execute on function public.list_drafts(uuid, text) to authenticated;
