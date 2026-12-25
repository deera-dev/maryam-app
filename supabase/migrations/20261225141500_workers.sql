create extension if not exists fuzzystrmatch with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create table public.workers (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  code text not null check (code ~ '^[A-Z0-9][A-Z0-9 ./-]{0,19}$'),
  name text not null check (length(trim(name)) between 1 and 100),
  phone text check (phone ~ '^[0-9+][0-9 -]{5,19}$'),
  note text check (length(note) <= 500),
  does_sewing boolean not null default true,
  does_finishing boolean not null default false,
  makes_samples boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id),
  constraint workers_work_check check (does_sewing or does_finishing or makes_samples)
);

create unique index workers_code_key on public.workers (brand_id, code) where archived_at is null;
create index workers_brand_id_name_idx on public.workers (brand_id, lower(name));
create index workers_created_by_idx on public.workers (created_by);

create type public.payment_account_kind as enum ('bank', 'e_wallet');

create table public.worker_payment_accounts (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  worker_id uuid not null,
  kind public.payment_account_kind not null,
  provider text not null check (length(trim(provider)) between 1 and 60),
  account_number text not null check (account_number ~ '^[0-9]{5,30}$'),
  account_holder text not null check (length(trim(account_holder)) between 1 and 100),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  replaced_at timestamptz,
  foreign key (worker_id, brand_id) references public.workers (id, brand_id)
);

create unique index worker_payment_accounts_current_key on public.worker_payment_accounts (worker_id)
where replaced_at is null;
create index worker_payment_accounts_brand_id_number_idx
on public.worker_payment_accounts (brand_id, account_number);
create index worker_payment_accounts_worker_id_idx on public.worker_payment_accounts (worker_id, brand_id);
create index worker_payment_accounts_created_by_idx on public.worker_payment_accounts (created_by);

alter table public.workers enable row level security;
alter table public.worker_payment_accounts enable row level security;

grant select on public.workers, public.worker_payment_accounts to authenticated;

create policy "payers read workers of their brands" on public.workers for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));
create policy "payers read worker accounts of their brands" on public.worker_payment_accounts
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));

create trigger write_audit_log after insert or update or delete on public.workers
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.worker_payment_accounts
for each row execute function private.write_audit_log('worker_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('worker_payment_accounts', 'account_number', 'view_salary');

insert into private.draft_forms (form_name, roles) values ('worker', '{sewing}');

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
  select id, name from public.workers;

create function private.close_worker_account(worker_id uuid) returns void
language sql set search_path = ''
as $$
  update public.worker_payment_accounts as accounts set replaced_at = now()
  where accounts.worker_id = close_worker_account.worker_id and accounts.replaced_at is null
$$;

create function public.save_worker(
  worker_id uuid,
  brand_id uuid,
  code text,
  name text,
  phone text,
  note text,
  does_sewing boolean,
  does_finishing boolean,
  makes_samples boolean,
  account_kind public.payment_account_kind default null,
  provider text default null,
  account_number text default null,
  account_holder text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  digits text := regexp_replace(coalesce(save_worker.account_number, ''), '[^0-9]', '', 'g');
  current_account public.worker_payment_accounts;
begin
  perform private.require_brand(save_worker.brand_id, '{sewing}');

  insert into public.workers as saved (
    id, brand_id, code, name, phone, note, does_sewing, does_finishing, makes_samples
  ) values (
    save_worker.worker_id,
    save_worker.brand_id,
    upper(regexp_replace(trim(save_worker.code), '\s+', ' ', 'g')),
    trim(save_worker.name),
    private.clean_text(save_worker.phone),
    private.clean_text(save_worker.note),
    save_worker.does_sewing,
    save_worker.does_finishing,
    save_worker.makes_samples
  )
  on conflict (id) do update set
    code = excluded.code,
    name = excluded.name,
    phone = excluded.phone,
    note = excluded.note,
    does_sewing = excluded.does_sewing,
    does_finishing = excluded.does_finishing,
    makes_samples = excluded.makes_samples
  where saved.brand_id = excluded.brand_id;
  if not found then
    raise exception 'This worker belongs to another brand' using errcode = '42501';
  end if;

  select * into current_account from public.worker_payment_accounts as accounts
  where accounts.worker_id = save_worker.worker_id and accounts.replaced_at is null;

  if digits = '' then
    perform private.close_worker_account(save_worker.worker_id);
  elsif (current_account.kind, current_account.provider, current_account.account_number, current_account.account_holder)
    is distinct from
    (save_worker.account_kind, trim(save_worker.provider), digits, trim(save_worker.account_holder))
  then
    perform private.close_worker_account(save_worker.worker_id);
    insert into public.worker_payment_accounts (
      brand_id, worker_id, kind, provider, account_number, account_holder
    ) values (
      save_worker.brand_id,
      save_worker.worker_id,
      save_worker.account_kind,
      trim(save_worker.provider),
      digits,
      trim(save_worker.account_holder)
    );
  end if;

  perform private.finish_draft(save_worker.draft_id, save_worker.editing_key);
end
$$;

create function public.set_worker_archived(worker_id uuid, archived boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_brand(
    (select workers.brand_id from public.workers where workers.id = set_worker_archived.worker_id),
    '{sewing}'
  );
  update public.workers as current_worker
  set archived_at = case when archived then coalesce(current_worker.archived_at, now()) end
  where current_worker.id = set_worker_archived.worker_id;
end
$$;

create type public.worker_resemblance as enum ('name', 'account_number');

create function public.find_similar_workers(
  brand_id uuid,
  worker_id uuid default null,
  name text default '',
  account_number text default ''
) returns table (
  id uuid,
  worker_code text,
  worker_name text,
  resemblance public.worker_resemblance
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  typed_name text := lower(trim(coalesce(find_similar_workers.name, '')));
  digits text := regexp_replace(coalesce(find_similar_workers.account_number, ''), '[^0-9]', '', 'g');
begin
  perform private.require_brand(find_similar_workers.brand_id, '{sewing}');

  return query
  select others.id, others.code, others.name, found.resemblance
  from public.workers as others
  cross join lateral (
    select 'name'::public.worker_resemblance as resemblance
    where typed_name <> '' and (
      extensions.levenshtein(lower(others.name), typed_name) <= case when length(typed_name) >= 5 then 2 else 1 end
      or extensions.similarity(lower(others.name), typed_name) >= 0.4
    )
    union all
    select 'account_number'
    where digits <> '' and exists (
      select from public.worker_payment_accounts as accounts
      where accounts.worker_id = others.id
        and accounts.replaced_at is null
        and accounts.account_number = digits
    )
  ) as found
  where others.brand_id = find_similar_workers.brand_id
    and others.id is distinct from find_similar_workers.worker_id
    and others.archived_at is null
  order by found.resemblance, extensions.levenshtein(lower(others.name), typed_name), others.name
  limit 5;
end
$$;

create type public.work_kind as enum ('sewing', 'finishing', 'samples');
create type public.worker_sort as enum ('code', 'name', 'newest');

create function public.list_workers(
  brand_id uuid,
  search text default '',
  only_kinds public.work_kind[] default '{}',
  only_statuses public.master_status[] default '{}',
  sort public.worker_sort default 'code',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  name text,
  phone text,
  does_sewing boolean,
  does_finishing boolean,
  makes_samples boolean,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      workers.*,
      case sort
        when 'newest' then -extract(epoch from workers.created_at)
        when 'code' then length(workers.code)
        else 0
      end as number_key,
      case when sort = 'code' then workers.code else lower(workers.name) end as text_key
    from public.workers
    where workers.brand_id = list_workers.brand_id
  )
  select
    sorted.id, sorted.code, sorted.name, sorted.phone,
    sorted.does_sewing, sorted.does_finishing, sorted.makes_samples, sorted.archived_at
  from sorted
  where (
      sorted.name ilike private.search_pattern(list_workers.search)
      or sorted.code ilike private.search_pattern(list_workers.search)
    )
    and (
      cardinality(only_kinds) = 0
      or sorted.does_sewing and 'sewing' = any (only_kinds)
      or sorted.does_finishing and 'finishing' = any (only_kinds)
      or sorted.makes_samples and 'samples' = any (only_kinds)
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

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.save_worker(
    uuid, uuid, text, text, text, text, boolean, boolean, boolean,
    public.payment_account_kind, text, text, text, uuid, uuid
  ),
  public.set_worker_archived(uuid, boolean),
  public.find_similar_workers(uuid, uuid, text, text),
  public.list_workers(
    uuid, text, public.work_kind[], public.master_status[], public.worker_sort, uuid, integer
  )
to authenticated;
