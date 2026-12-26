create type public.fixed_cost_sheet_status as enum ('upcoming', 'current', 'past', 'replaced', 'voided');
create type public.cost_gap as enum ('price', 'fabric', 'supply', 'sewing', 'finishing', 'fixed_cost');

create table public.fixed_cost_sheets (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  starts_on date not null,
  rounding_step integer not null check (rounding_step in (1, 100, 500, 1000)),
  is_replaced boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  check (case when is_replaced then voided_at is not null and void_reason is null
    else num_nonnulls(voided_at, void_reason) in (0, 2) end)
);

create unique index fixed_cost_sheets_starts_on_key on public.fixed_cost_sheets (brand_id, starts_on)
where voided_at is null;
create index fixed_cost_sheets_brand_id_idx on public.fixed_cost_sheets (brand_id);
create index fixed_cost_sheets_created_by_idx on public.fixed_cost_sheets (created_by);
create index fixed_cost_sheets_voided_by_idx on public.fixed_cost_sheets (voided_by);

create table public.fixed_costs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  fixed_cost_sheet_id uuid not null,
  location_id uuid,
  name text not null check (name = trim(name) and length(name) between 1 and 60),
  yearly_total bigint check (yearly_total between 1 and 1000000000000),
  yearly_pieces integer check (yearly_pieces between 1 and 100000000),
  amount bigint not null check (amount between 1 and 100000000),
  sort_order integer not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (fixed_cost_sheet_id, brand_id) references public.fixed_cost_sheets (id, brand_id),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  check (num_nulls(yearly_total, yearly_pieces) in (0, 2))
);

create unique index fixed_costs_name_key on public.fixed_costs (fixed_cost_sheet_id, location_id, lower(name))
nulls not distinct;
create index fixed_costs_brand_id_idx on public.fixed_costs (brand_id);
create index fixed_costs_sheet_idx on public.fixed_costs (fixed_cost_sheet_id, brand_id);
create index fixed_costs_location_id_idx on public.fixed_costs (location_id, brand_id);
create index fixed_costs_created_by_idx on public.fixed_costs (created_by);

alter table public.fixed_cost_sheets enable row level security;
alter table public.fixed_costs enable row level security;
grant select on public.fixed_cost_sheets, public.fixed_costs to authenticated;
create policy "owners read the fixed cost sheets of their brands" on public.fixed_cost_sheets for select to authenticated
using (brand_id in (select private.owned_brand_ids()));
create policy "owners read the fixed costs of their brands" on public.fixed_costs for select to authenticated
using (brand_id in (select private.owned_brand_ids()));

create trigger write_audit_log after insert or update or delete on public.fixed_cost_sheets
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.fixed_costs
for each row execute function private.write_audit_log('fixed_cost_sheet_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('fixed_costs', 'fixed_cost_sheet_id', 'view_cost'),
  ('fixed_costs', 'amount', 'view_cost'),
  ('fixed_costs', 'yearly_total', 'view_salary'),
  ('fixed_costs', 'yearly_pieces', 'view_salary');
insert into private.history_parents (child_table, parent_table, roles) values
  ('fixed_costs', 'fixed_cost_sheets', '{}');
insert into private.history_tables (table_name, place, parts) values
  ('fixed_cost_sheets', 'main', '{settings,products}'),
  ('fixed_costs', 'detail', '{settings,products}');

do $$
begin
  execute 'create or replace view private.record_names as '
    || rtrim(pg_get_viewdef('private.record_names'::regclass), ';')
    || $names$
      union all
      select sheets.id, to_char(sheets.starts_on, 'FMDD/FMMM/YYYY') from public.fixed_cost_sheets as sheets
      union all
      select lines.id, lines.name from public.fixed_costs as lines
    $names$;
end
$$;

alter table private.draft_forms add column only_owners boolean not null default false;
insert into private.draft_forms (form_name, only_owners) values ('fixed_costs', true);

create or replace function private.can_open_draft(brand_id uuid, form_name text, record_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from private.draft_forms as forms
    where forms.form_name = can_open_draft.form_name
      and (
        forms.permission is null
        or coalesce(private.holds_permission(can_open_draft.brand_id, forms.permission), false)
      )
      and case
        when forms.is_personal then
          can_open_draft.record_id is not distinct from (select private.current_staff_id())
          and can_open_draft.brand_id in (select private.accessible_brand_ids())
        when forms.only_owners then can_open_draft.brand_id in (select private.owned_brand_ids())
        when forms.only_money_roles then can_open_draft.brand_id in (select private.money_brand_ids())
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

create function private.require_owner(brand_id uuid) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if require_owner.brand_id is null
    or require_owner.brand_id not in (select private.owned_brand_ids()) then
    raise exception 'Only an owner opens this' using errcode = '42501';
  end if;
end
$$;

create function private.typed_fixed_costs(lines jsonb, rounding_step integer) returns table (
  place integer,
  name text,
  location_id uuid,
  yearly_total bigint,
  yearly_pieces integer,
  amount bigint
)
language sql immutable set search_path = ''
as $$
  select
    entry.place::integer,
    trim(line.name),
    line.location_id,
    line.yearly_total,
    line.yearly_pieces,
    case
      when line.yearly_total is null then line.amount
      else (
        ceil(line.yearly_total::numeric / nullif(line.yearly_pieces, 0) / typed_fixed_costs.rounding_step)
          * typed_fixed_costs.rounding_step
      )::bigint
    end
  from jsonb_array_elements(typed_fixed_costs.lines) with ordinality as entry (typed, place)
  cross join lateral jsonb_to_record(entry.typed) as line (
    name text, location_id uuid, yearly_total bigint, yearly_pieces integer, amount bigint
  )
$$;

create function private.fixed_costs_reach(brand_id uuid, starts_on date) returns table (
  model_count integer,
  changed_final_count integer
)
language sql stable set search_path = ''
as $$
  select
    count(*)::integer,
    count(*) filter (where costs.is_final and exists (
      select from public.fixed_cost_sheets as earlier
      where earlier.brand_id = models.brand_id and earlier.voided_at is null and earlier.starts_on <= models.cut_on
    ))::integer
  from public.product_models as models
  join private.product_model_costs as costs on costs.product_model_id = models.id
  where models.brand_id = fixed_costs_reach.brand_id
    and models.voided_at is null
    and costs.pieces > 0
    and models.cut_on >= fixed_costs_reach.starts_on
    and not exists (
      select from public.fixed_cost_sheets as later
      where later.brand_id = models.brand_id and later.voided_at is null
        and later.starts_on > fixed_costs_reach.starts_on and later.starts_on <= models.cut_on
    )
$$;

create function private.production_fixed_costs(fixed_cost_sheet_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(
    jsonb_agg(jsonb_build_object('id', lines.id, 'name', lines.name, 'amount', lines.amount) order by lines.sort_order),
    '[]'
  )
  from public.fixed_costs as lines
  where lines.fixed_cost_sheet_id = production_fixed_costs.fixed_cost_sheet_id and lines.location_id is null
$$;

create function private.store_costs(fixed_cost_sheet_id uuid, production_cost bigint) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', stores.id, 'name', stores.name, 'added', stores.added,
        'unit_cost', store_costs.production_cost + stores.added
      )
      order by stores.name
    ),
    '[]'
  )
  from (
    select locations.id, locations.name, sum(lines.amount)::bigint as added
    from public.fixed_costs as lines
    join public.locations on locations.id = lines.location_id
    where lines.fixed_cost_sheet_id = store_costs.fixed_cost_sheet_id and locations.archived_at is null
    group by locations.id
  ) as stores
$$;

create view private.full_model_costs as
  select
    costs.*,
    sheet.id as fixed_cost_sheet_id,
    added.amount as fixed_cost,
    case when cardinality(missing.gaps) = 0 then costs.unit_cost + added.amount end as production_cost,
    costs.unit_cost + coalesce(added.amount, 0) as cost_so_far,
    missing.gaps
  from private.product_model_costs as costs
  join public.product_models as models on models.id = costs.product_model_id
  left join lateral (
    select sheets.id
    from public.fixed_cost_sheets as sheets
    where sheets.brand_id = costs.brand_id and sheets.voided_at is null and sheets.starts_on <= models.cut_on
    order by sheets.starts_on desc
    limit 1
  ) as sheet on true
  cross join lateral (
    select case when sheet.id is not null then coalesce(sum(lines.amount), 0)::bigint end as amount
    from public.fixed_costs as lines
    where lines.fixed_cost_sheet_id = sheet.id and lines.location_id is null
  ) as added
  cross join lateral (
    select array_remove(array[
      case when costs.unpriced > 0 then 'price' end,
      case when not exists (
        select from public.fabric_usages as usages where usages.product_model_id = models.id
      ) then 'fabric' end,
      case when not exists (
        select from public.supply_usages as usages
        where usages.product_model_id = models.id and usages.voided_at is null
      ) then 'supply' end,
      case when costs.sewing_cost = 0 then 'sewing' end,
      case when costs.finishing_cost = 0 then 'finishing' end,
      case when sheet.id is null then 'fixed_cost' end
    ]::public.cost_gap[], null) as gaps
  ) as missing;

create function public.preview_fixed_costs(
  brand_id uuid,
  starts_on date,
  rounding_step integer,
  lines jsonb
) returns table (
  amounts jsonb,
  production_total bigint,
  stores jsonb,
  model_count integer,
  changed_final_count integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_owner(preview_fixed_costs.brand_id);

  return query
  with typed as (
    select * from private.typed_fixed_costs(preview_fixed_costs.lines, preview_fixed_costs.rounding_step)
  )
  select
    (select coalesce(jsonb_agg(typed.amount order by typed.place), '[]') from typed),
    (select coalesce(sum(typed.amount), 0)::bigint from typed where typed.location_id is null),
    (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('id', stores.id, 'name', stores.name, 'added', stores.added) order by stores.name
        ),
        '[]'
      )
      from (
        select locations.id, locations.name, sum(typed.amount)::bigint as added
        from typed
        join public.locations
          on locations.id = typed.location_id and locations.brand_id = preview_fixed_costs.brand_id
        group by locations.id
      ) as stores
    ),
    reach.model_count,
    reach.changed_final_count
  from private.fixed_costs_reach(preview_fixed_costs.brand_id, preview_fixed_costs.starts_on) as reach;
end
$$;

create function public.save_fixed_costs(
  brand_id uuid,
  starts_on date,
  rounding_step integer,
  lines jsonb,
  is_confirmed boolean default false,
  draft_id uuid default null,
  editing_key uuid default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  sheet_id uuid := gen_random_uuid();
  finished integer;
begin
  perform private.require_owner(save_fixed_costs.brand_id);
  perform from public.brands where brands.id = save_fixed_costs.brand_id for no key update;
  if save_fixed_costs.starts_on is null
    or save_fixed_costs.starts_on not between date '2020-01-01'
      and (now() at time zone 'Asia/Jakarta')::date + 366 then
    raise exception 'This day is too far away' using errcode = 'PS001';
  end if;
  if jsonb_array_length(save_fixed_costs.lines) not between 1 and 100 then
    raise exception 'There are no costs here' using errcode = 'PS002';
  end if;
  select reach.changed_final_count into finished
  from private.fixed_costs_reach(save_fixed_costs.brand_id, save_fixed_costs.starts_on) as reach;
  if finished > 0 and not save_fixed_costs.is_confirmed then
    raise exception 'This changes the cost of finished models' using errcode = 'PS003';
  end if;
  if exists (
    select from private.typed_fixed_costs(save_fixed_costs.lines, save_fixed_costs.rounding_step) as typed
    where typed.location_id is not null
      and not exists (
        select from public.locations
        where locations.id = typed.location_id
          and locations.brand_id = save_fixed_costs.brand_id
          and locations.kind = 'store'
          and locations.archived_at is null
      )
  ) then
    raise exception 'This is not a store of the brand' using errcode = 'PS005';
  end if;

  update public.fixed_cost_sheets as earlier set
    voided_at = now(), voided_by = private.current_staff_id(), is_replaced = true
  where earlier.brand_id = save_fixed_costs.brand_id
    and earlier.starts_on = save_fixed_costs.starts_on
    and earlier.voided_at is null;

  insert into public.fixed_cost_sheets (id, brand_id, starts_on, rounding_step)
  values (sheet_id, save_fixed_costs.brand_id, save_fixed_costs.starts_on, save_fixed_costs.rounding_step);
  insert into public.fixed_costs (
    brand_id, fixed_cost_sheet_id, location_id, name, yearly_total, yearly_pieces, amount, sort_order
  )
  select
    save_fixed_costs.brand_id, sheet_id, typed.location_id, typed.name, typed.yearly_total, typed.yearly_pieces,
    typed.amount, typed.place
  from private.typed_fixed_costs(save_fixed_costs.lines, save_fixed_costs.rounding_step) as typed;

  perform private.finish_draft(save_fixed_costs.draft_id, save_fixed_costs.editing_key);
  return sheet_id;
end
$$;

create function public.void_fixed_cost_sheet(fixed_cost_sheet_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  sheet public.fixed_cost_sheets;
  given_reason text;
begin
  select * into sheet from public.fixed_cost_sheets as sheets
  where sheets.id = void_fixed_cost_sheet.fixed_cost_sheet_id
  for update;
  perform private.require_owner(sheet.brand_id);
  if sheet.voided_at is not null then
    raise exception 'These costs are no longer in use' using errcode = 'PS004';
  end if;
  given_reason := private.require_reason(void_fixed_cost_sheet.reason);

  update public.fixed_cost_sheets as current_sheet set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_sheet.id = sheet.id;
end
$$;

create view private.dated_fixed_cost_sheets as
  select
    sheets.*,
    (case
      when sheets.is_replaced then 'replaced'
      when sheets.voided_at is not null then 'voided'
      when sheets.starts_on > days.today then 'upcoming'
      when following.starts_on <= days.today then 'past'
      else 'current'
    end)::public.fixed_cost_sheet_status as status,
    following.starts_on - 1 as ends_on
  from public.fixed_cost_sheets as sheets
  cross join (select (now() at time zone 'Asia/Jakarta')::date as today) as days
  left join lateral (
    select min(later.starts_on) as starts_on
    from public.fixed_cost_sheets as later
    where sheets.voided_at is null and later.brand_id = sheets.brand_id
      and later.voided_at is null and later.starts_on > sheets.starts_on
  ) as following on true;

create function public.get_fixed_costs(brand_id uuid, fixed_cost_sheet_id uuid default null) returns table (
  id uuid,
  starts_on date,
  ends_on date,
  rounding_step integer,
  status public.fixed_cost_sheet_status,
  production_total bigint,
  lines jsonb,
  stores jsonb,
  model_count integer,
  changed_final_count integer,
  created_at timestamptz,
  created_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_owner(get_fixed_costs.brand_id);

  return query
  select
    sheets.id, sheets.starts_on, sheets.ends_on, sheets.rounding_step, sheets.status,
    (
      select coalesce(sum(costs.amount), 0)::bigint from public.fixed_costs as costs
      where costs.fixed_cost_sheet_id = sheets.id and costs.location_id is null
    ),
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', costs.id, 'name', costs.name, 'location_id', costs.location_id, 'location_name', locations.name,
          'yearly_total', costs.yearly_total, 'yearly_pieces', costs.yearly_pieces, 'amount', costs.amount
        )
        order by costs.sort_order
      )
      from public.fixed_costs as costs
      left join public.locations on locations.id = costs.location_id
      where costs.fixed_cost_sheet_id = sheets.id
    ),
    private.store_costs(sheets.id, null),
    case when sheets.voided_at is null then reach.model_count else 0 end,
    case when sheets.voided_at is null then reach.changed_final_count else 0 end,
    sheets.created_at, private.staff_name(sheets.created_by),
    sheets.voided_at, private.staff_name(sheets.voided_by), sheets.void_reason
  from private.dated_fixed_cost_sheets as sheets
  cross join lateral private.fixed_costs_reach(sheets.brand_id, sheets.starts_on) as reach
  where sheets.brand_id = get_fixed_costs.brand_id
    and case
      when get_fixed_costs.fixed_cost_sheet_id is null then sheets.status = 'current'
      else sheets.id = get_fixed_costs.fixed_cost_sheet_id
    end;
end
$$;

create function public.list_fixed_cost_sheets(
  brand_id uuid,
  search text default '',
  only_statuses public.fixed_cost_sheet_status[] default '{}',
  sort public.history_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  starts_on date,
  ends_on date,
  status public.fixed_cost_sheet_status,
  names text,
  production_total bigint,
  store_total bigint,
  created_by_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_owner(list_fixed_cost_sheets.brand_id);

  return query
  with sorted as (
    select
      sheets.*, costs.names, costs.production_total, costs.store_total,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from sheets.starts_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from sheets.created_at) as time_key
    from private.dated_fixed_cost_sheets as sheets
    cross join lateral (
      select
        string_agg(lines.name, ', ' order by lines.sort_order) as names,
        coalesce(sum(lines.amount) filter (where lines.location_id is null), 0)::bigint as production_total,
        coalesce(sum(lines.amount) filter (where lines.location_id is not null), 0)::bigint as store_total
      from public.fixed_costs as lines
      where lines.fixed_cost_sheet_id = sheets.id
    ) as costs
    where sheets.brand_id = list_fixed_cost_sheets.brand_id
  )
  select
    sorted.id, sorted.starts_on, sorted.ends_on, sorted.status, sorted.names, sorted.production_total,
    sorted.store_total, private.staff_name(sorted.created_by)
  from sorted
  where sorted.names ilike private.search_pattern(list_fixed_cost_sheets.search)
    and (
      case when cardinality(only_statuses) = 0 then sorted.voided_at is null
      else sorted.status = any (only_statuses) end
    )
    and (
      after_id is null
      or (sorted.day_key, sorted.time_key, sorted.id) > (
        select last_seen.day_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.day_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

drop function public.get_product_costs(uuid);

create function public.get_product_costs(product_model_id uuid) returns table (
  code text,
  pieces integer,
  passed integer,
  rejected integer,
  status public.cost_status,
  fabric_cost bigint,
  supply_cost bigint,
  sewing_cost bigint,
  lining_cost bigint,
  embroidery_cost bigint,
  finishing_cost bigint,
  total_cost bigint,
  unit_cost bigint,
  reject_loss bigint,
  unpriced integer,
  fixed_cost bigint,
  production_cost bigint,
  cost_so_far bigint,
  gaps public.cost_gap[],
  fixed_costs jsonb,
  store_costs jsonb,
  finishing_tasks jsonb,
  reject_reasons jsonb,
  typed jsonb
)
language sql stable security definer set search_path = ''
as $$
  select
    models.code, costs.pieces, costs.passed, costs.rejected,
    (case when costs.is_final then 'final' else 'provisional' end)::public.cost_status,
    costs.fabric_cost, costs.supply_cost, costs.sewing_cost, costs.lining_cost, costs.embroidery_cost,
    costs.finishing_cost, costs.total_cost, costs.unit_cost, costs.reject_loss, costs.unpriced,
    costs.fixed_cost, costs.production_cost, costs.cost_so_far, costs.gaps,
    private.production_fixed_costs(costs.fixed_cost_sheet_id),
    private.store_costs(costs.fixed_cost_sheet_id, costs.production_cost),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', tasks.id, 'name', tasks.name, 'quantity', done.quantity, 'amount', done.amount)
        order by tasks.sort_order, tasks.name
      ), '[]')
      from (
        select logs.finishing_task_id, sum(logs.quantity) as quantity, sum(logs.quantity * logs.rate) as amount
        from public.finishing_work_logs as logs
        where logs.product_model_id = models.id and logs.voided_at is null
        group by logs.finishing_task_id
      ) as done
      join public.finishing_tasks as tasks on tasks.id = done.finishing_task_id
    ),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', reasons.id, 'name', reasons.name, 'quantity', ruined.quantity)
        order by ruined.quantity desc, reasons.name
      ), '[]')
      from (
        select found.reject_reason_id, sum(found.quantity) as quantity
        from (
          select lines.reject_reason_id, lines.quantity
          from public.sewing_cards as cards
          join public.inspections on inspections.sewing_card_id = cards.id and inspections.voided_at is null
          join public.inspection_items as lines
            on lines.inspection_id = inspections.id and lines.outcome = 'rejected'
          where cards.product_model_id = models.id
          union all
          select defects.reject_reason_id, defects.quantity
          from public.finishing_defects as defects
          join public.product_items as items on items.id = defects.product_item_id
          where items.product_model_id = models.id and defects.outcome = 'rejected' and defects.voided_at is null
        ) as found
        group by found.reject_reason_id
      ) as ruined
      join public.reject_reasons as reasons on reasons.id = ruined.reject_reason_id
    ),
    (
      select jsonb_build_object(
        'basis', kept.basis, 'lining_cost', kept.lining_cost, 'embroidery_cost', kept.embroidery_cost, 'note', kept.note
      )
      from public.product_model_costs as kept where kept.product_model_id = models.id
    )
  from private.full_model_costs as costs
  join public.product_models as models on models.id = costs.product_model_id
  where costs.product_model_id = get_product_costs.product_model_id
    and private.holds_permission(costs.brand_id, 'view_cost')
$$;

drop function public.list_product_costs(
  uuid, text, public.cost_status[], boolean, date, date, public.cost_sort, uuid, integer
);

create function public.list_product_costs(
  brand_id uuid,
  search text default '',
  only_statuses public.cost_status[] default '{}',
  only_with_loss boolean default null,
  only_complete boolean default null,
  cut_from date default null,
  cut_until date default null,
  sort public.cost_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  period_label text,
  photo_path text,
  cut_on date,
  pieces integer,
  passed integer,
  rejected integer,
  status public.cost_status,
  fabric_cost bigint,
  supply_cost bigint,
  sewing_cost bigint,
  extra_cost bigint,
  finishing_cost bigint,
  total_cost bigint,
  unit_cost bigint,
  reject_loss bigint,
  unpriced integer,
  fixed_cost bigint,
  production_cost bigint,
  cost_so_far bigint,
  gaps public.cost_gap[],
  store_costs jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if not private.holds_permission(list_product_costs.brand_id, 'view_cost') then
    raise exception 'Costs are closed' using errcode = '42501';
  end if;

  return query
  with sorted as (
    select
      models.id, models.code, models.photo_path, models.cut_on,
      costs.*,
      (case when costs.is_final then 'final' else 'provisional' end)::public.cost_status as status,
      case sort
        when 'unit_cost' then -coalesce(costs.cost_so_far, 0)
        when 'reject_loss' then -coalesce(costs.reject_loss, 0)
        when 'newest' then -extract(epoch from models.cut_on)
        else 0
      end as number_key,
      case sort
        when 'newest' then -extract(epoch from models.created_at)
        else 0
      end as time_key
    from public.product_models as models
    join private.full_model_costs as costs on costs.product_model_id = models.id
    where models.brand_id = list_product_costs.brand_id
      and models.voided_at is null and models.archived_at is null
      and costs.pieces > 0
      and models.code ilike private.search_pattern(list_product_costs.search)
      and (cut_from is null or models.cut_on >= cut_from)
      and (cut_until is null or models.cut_on <= cut_until)
  )
  select
    sorted.id, sorted.code, private.period_label(sorted.id), sorted.photo_path, sorted.cut_on, sorted.pieces,
    sorted.passed, sorted.rejected, sorted.status, sorted.fabric_cost, sorted.supply_cost, sorted.sewing_cost,
    sorted.lining_cost + sorted.embroidery_cost, sorted.finishing_cost, sorted.total_cost, sorted.unit_cost,
    sorted.reject_loss, sorted.unpriced, sorted.fixed_cost, sorted.production_cost, sorted.cost_so_far,
    sorted.gaps, private.store_costs(sorted.fixed_cost_sheet_id, sorted.production_cost)
  from sorted
  where (cardinality(only_statuses) = 0 or sorted.status = any (only_statuses))
    and (only_with_loss is null or only_with_loss = (sorted.rejected > 0))
    and (only_complete is null or only_complete = (cardinality(sorted.gaps) = 0))
    and (
      after_id is null
      or (sorted.number_key, sorted.time_key, sorted.code, sorted.id) > (
        select last_seen.number_key, last_seen.time_key, last_seen.code, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.time_key, sorted.code, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.preview_fixed_costs(uuid, date, integer, jsonb),
  public.save_fixed_costs(uuid, date, integer, jsonb, boolean, uuid, uuid),
  public.void_fixed_cost_sheet(uuid, text),
  public.get_fixed_costs(uuid, uuid),
  public.list_fixed_cost_sheets(uuid, text, public.fixed_cost_sheet_status[], public.history_sort, uuid, integer),
  public.get_product_costs(uuid),
  public.list_product_costs(
    uuid, text, public.cost_status[], boolean, boolean, date, date, public.cost_sort, uuid, integer
  )
to authenticated;
