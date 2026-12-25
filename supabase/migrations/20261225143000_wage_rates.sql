create type public.wage_level as enum ('easy', 'medium', 'hard');

create table public.sewing_workshops (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  code text not null check (code ~ '^[A-Z0-9][A-Z0-9 ./-]{0,19}$'),
  name text not null check (length(trim(name)) between 1 and 100),
  phone text check (phone ~ '^[0-9+][0-9 -]{5,19}$'),
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id)
);

create unique index sewing_workshops_code_key on public.sewing_workshops (brand_id, code)
where archived_at is null;
create index sewing_workshops_brand_id_name_idx on public.sewing_workshops (brand_id, lower(name));
create index sewing_workshops_created_by_idx on public.sewing_workshops (created_by);

create table public.wage_rates (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  sewing_workshop_id uuid,
  level public.wage_level not null,
  amount bigint not null check (amount between 1 and 10000000),
  effective_from date not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (sewing_workshop_id, brand_id) references public.sewing_workshops (id, brand_id),
  constraint wage_rates_day_key unique nulls not distinct (brand_id, sewing_workshop_id, level, effective_from)
);

create index wage_rates_sewing_workshop_id_idx on public.wage_rates (sewing_workshop_id, brand_id);
create index wage_rates_created_by_idx on public.wage_rates (created_by);

alter table public.sewing_workshops enable row level security;
alter table public.wage_rates enable row level security;

grant select,
  insert (id, brand_id, code, name, phone, note),
  update (code, name, phone, note, archived_at)
on public.sewing_workshops to authenticated;
grant select on public.wage_rates to authenticated;

create policy "payers read workshops of their brands" on public.sewing_workshops for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));
create policy "managers add workshops to their brands" on public.sewing_workshops for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));
create policy "managers edit workshops of their brands" on public.sewing_workshops for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));
create policy "payers read wage rates of their brands" on public.wage_rates for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));

create trigger write_audit_log after insert or update or delete on public.sewing_workshops
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.wage_rates
for each row execute function private.write_audit_log('sewing_workshop_id');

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
  select id, name from public.sewing_workshops;

insert into private.draft_forms (form_name) values ('sewing_workshop'), ('wage_rates'), ('workshop_rates');

create function public.save_sewing_workshop(
  sewing_workshop_id uuid,
  brand_id uuid,
  code text,
  name text,
  phone text,
  note text,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.sewing_workshops (id, brand_id, code, name, phone, note)
  values (
    save_sewing_workshop.sewing_workshop_id,
    save_sewing_workshop.brand_id,
    upper(regexp_replace(trim(save_sewing_workshop.code), '\s+', ' ', 'g')),
    trim(save_sewing_workshop.name),
    private.clean_text(save_sewing_workshop.phone),
    private.clean_text(save_sewing_workshop.note)
  )
  on conflict (id) do update
  set code = excluded.code, name = excluded.name, phone = excluded.phone, note = excluded.note;

  perform private.finish_draft(save_sewing_workshop.draft_id, save_sewing_workshop.editing_key);
end
$$;

create function public.set_sewing_workshop_archived(sewing_workshop_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.sewing_workshops as current_workshop
  set archived_at = case when archived then coalesce(current_workshop.archived_at, now()) end
  where current_workshop.id = set_sewing_workshop_archived.sewing_workshop_id;
  perform private.require_change(found);
end
$$;

create function public.list_sewing_workshops(
  brand_id uuid,
  search text default '',
  only_statuses public.master_status[] default '{}',
  sort public.name_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  name text,
  phone text,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      workshops.*,
      case when sort = 'newest' then -extract(epoch from workshops.created_at) else 0 end as number_key,
      lower(workshops.name) as text_key
    from public.sewing_workshops as workshops
    where workshops.brand_id = list_sewing_workshops.brand_id
  )
  select sorted.id, sorted.code, sorted.name, sorted.phone, sorted.archived_at
  from sorted
  where (
      sorted.name ilike private.search_pattern(list_sewing_workshops.search)
      or sorted.code ilike private.search_pattern(list_sewing_workshops.search)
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

create function private.wage_rate_on(
  brand_id uuid,
  sewing_workshop_id uuid,
  level public.wage_level,
  day date
) returns bigint
language sql stable set search_path = ''
as $$
  select rates.amount
  from public.wage_rates as rates
  where rates.brand_id = wage_rate_on.brand_id
    and rates.sewing_workshop_id is not distinct from wage_rate_on.sewing_workshop_id
    and rates.level = wage_rate_on.level
  order by
    rates.effective_from > wage_rate_on.day,
    case when rates.effective_from <= wage_rate_on.day then wage_rate_on.day - rates.effective_from end,
    rates.effective_from
  limit 1
$$;

create function public.save_wage_rates(
  brand_id uuid,
  effective_from date,
  easy bigint,
  medium bigint,
  hard bigint,
  sewing_workshop_id uuid default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_brand(save_wage_rates.brand_id, '{}');
  if save_wage_rates.effective_from < (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A wage cannot change in the past' using errcode = 'WG001';
  end if;

  insert into public.wage_rates as saved (brand_id, sewing_workshop_id, level, amount, effective_from)
  select
    save_wage_rates.brand_id,
    save_wage_rates.sewing_workshop_id,
    typed.level,
    typed.amount,
    save_wage_rates.effective_from
  from (values
    ('easy'::public.wage_level, save_wage_rates.easy),
    ('medium', save_wage_rates.medium),
    ('hard', save_wage_rates.hard)
  ) as typed (level, amount)
  on conflict on constraint wage_rates_day_key do update set amount = excluded.amount
  where saved.amount <> excluded.amount;

  perform private.finish_draft(save_wage_rates.draft_id, save_wage_rates.editing_key);
end
$$;

create function public.cancel_wage_rates(
  brand_id uuid,
  effective_from date,
  sewing_workshop_id uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_brand(cancel_wage_rates.brand_id, '{}');
  if cancel_wage_rates.effective_from <= (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'This wage is already in use' using errcode = 'WG002';
  end if;

  delete from public.wage_rates as rates
  where rates.brand_id = cancel_wage_rates.brand_id
    and rates.sewing_workshop_id is not distinct from cancel_wage_rates.sewing_workshop_id
    and rates.effective_from = cancel_wage_rates.effective_from;
end
$$;

create type public.wage_rate_status as enum ('upcoming', 'current', 'past');

create function public.list_wage_rates(brand_id uuid, sewing_workshop_id uuid default null) returns table (
  effective_from date,
  easy bigint,
  medium bigint,
  hard bigint,
  status public.wage_rate_status
)
language sql stable security invoker set search_path = ''
as $$
  with days as (
    select
      rates.effective_from,
      max(rates.amount) filter (where rates.level = 'easy') as easy,
      max(rates.amount) filter (where rates.level = 'medium') as medium,
      max(rates.amount) filter (where rates.level = 'hard') as hard,
      rates.effective_from > (now() at time zone 'Asia/Jakarta')::date as is_upcoming
    from public.wage_rates as rates
    where rates.brand_id = list_wage_rates.brand_id
      and rates.sewing_workshop_id is not distinct from list_wage_rates.sewing_workshop_id
    group by rates.effective_from
  )
  select
    days.effective_from,
    days.easy,
    days.medium,
    days.hard,
    (case
      when days.is_upcoming then 'upcoming'
      when row_number() over (partition by days.is_upcoming order by days.effective_from desc) = 1 then 'current'
      else 'past'
    end)::public.wage_rate_status
  from days
  order by days.effective_from desc
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.save_sewing_workshop(uuid, uuid, text, text, text, text, uuid, uuid),
  public.set_sewing_workshop_archived(uuid, boolean),
  public.list_sewing_workshops(uuid, text, public.master_status[], public.name_sort, uuid, integer),
  public.save_wage_rates(uuid, date, bigint, bigint, bigint, uuid, uuid, uuid),
  public.cancel_wage_rates(uuid, date, uuid),
  public.list_wage_rates(uuid, uuid)
to authenticated;
