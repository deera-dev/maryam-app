create function private.patch_function(target text, changes text[][], is_replaced boolean default false) returns void
language plpgsql set search_path = ''
as $$
declare
  found_function regprocedure := case
    when strpos(patch_function.target, '(') > 0 then patch_function.target::regprocedure
    else patch_function.target::regproc::oid::regprocedure
  end;
  definition text := pg_get_functiondef(found_function);
begin
  for place in 1 .. array_length(patch_function.changes, 1) loop
    if strpos(definition, changes[place][1]) = 0 then
      raise exception 'The function % changed: % is not in it', target, changes[place][1];
    end if;
    definition := replace(definition, changes[place][1], changes[place][2]);
  end loop;
  if patch_function.is_replaced then
    execute 'drop function ' || found_function;
  end if;
  execute definition;
end
$$;

create table public.addition_kinds (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 50),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id)
);
create unique index addition_kinds_brand_id_name_key on public.addition_kinds (brand_id, lower(name)) where archived_at is null;
create index addition_kinds_brand_id_idx on public.addition_kinds (brand_id);
create index addition_kinds_created_by_idx on public.addition_kinds (created_by);
alter table public.addition_kinds enable row level security;
grant select, insert (id, brand_id, name), update (name, archived_at) on public.addition_kinds to authenticated;
create policy "staff read addition kinds of their brands" on public.addition_kinds for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "managers add addition kinds to their brands" on public.addition_kinds for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));
create policy "managers edit addition kinds of their brands" on public.addition_kinds for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));
create trigger write_audit_log after insert or update or delete on public.addition_kinds
for each row execute function private.write_audit_log();

create table public.deduction_kinds (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 50),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id)
);
create unique index deduction_kinds_brand_id_name_key on public.deduction_kinds (brand_id, lower(name)) where archived_at is null;
create index deduction_kinds_brand_id_idx on public.deduction_kinds (brand_id);
create index deduction_kinds_created_by_idx on public.deduction_kinds (created_by);
alter table public.deduction_kinds enable row level security;
grant select, insert (id, brand_id, name), update (name, archived_at) on public.deduction_kinds to authenticated;
create policy "staff read deduction kinds of their brands" on public.deduction_kinds for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "managers add deduction kinds to their brands" on public.deduction_kinds for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));
create policy "managers edit deduction kinds of their brands" on public.deduction_kinds for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));
create trigger write_audit_log after insert or update or delete on public.deduction_kinds
for each row execute function private.write_audit_log();

insert into private.history_tables (table_name, place, parts) values
  ('addition_kinds', 'main', '{wages}'),
  ('deduction_kinds', 'main', '{wages}');
insert into private.draft_forms (form_name, roles) values
  ('addition_kind', '{}'),
  ('deduction_kind', '{}');

create function private.add_first_adjustment_kinds() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.addition_kinds (brand_id, name)
  select new.id, first.name
  from unnest(array['Bonus', 'Persenan', 'Lembur', 'THR', 'Uang makan', 'Lainnya']) as first (name);
  insert into public.deduction_kinds (brand_id, name)
  select new.id, first.name from unnest(array['Denda', 'Ganti barang rusak', 'Lainnya']) as first (name);
  return null;
end
$$;
create trigger add_first_adjustment_kinds after insert on public.brands
for each row execute function private.add_first_adjustment_kinds();

insert into public.addition_kinds (brand_id, name)
select brands.id, first.name
from public.brands
cross join unnest(array['Bonus', 'Persenan', 'Lembur', 'THR', 'Uang makan', 'Lainnya']) as first (name);
insert into public.deduction_kinds (brand_id, name)
select brands.id, first.name
from public.brands
cross join unnest(array['Denda', 'Ganti barang rusak', 'Lainnya']) as first (name);

alter table public.pay_adjustments
  add column addition_kind_id uuid,
  add column deduction_kind_id uuid,
  add foreign key (addition_kind_id, brand_id) references public.addition_kinds (id, brand_id),
  add foreign key (deduction_kind_id, brand_id) references public.deduction_kinds (id, brand_id),
  add constraint pay_adjustments_kind_check check (
    case direction when 'addition' then deduction_kind_id else addition_kind_id end is null
  );
create index pay_adjustments_addition_kind_idx on public.pay_adjustments (addition_kind_id, brand_id);
create index pay_adjustments_deduction_kind_idx on public.pay_adjustments (deduction_kind_id, brand_id);
alter table public.salary_adjustments
  add column addition_kind_id uuid,
  add column deduction_kind_id uuid,
  add foreign key (addition_kind_id, brand_id) references public.addition_kinds (id, brand_id),
  add foreign key (deduction_kind_id, brand_id) references public.deduction_kinds (id, brand_id),
  add constraint salary_adjustments_kind_check check (
    case direction when 'addition' then deduction_kind_id else addition_kind_id end is null
  );
create index salary_adjustments_addition_kind_idx on public.salary_adjustments (addition_kind_id, brand_id);
create index salary_adjustments_deduction_kind_idx on public.salary_adjustments (deduction_kind_id, brand_id);

create function private.adjustment_kind_name(addition_kind_id uuid, deduction_kind_id uuid) returns text
language sql stable set search_path = ''
as $$
  select kinds.name from public.addition_kinds as kinds where kinds.id = adjustment_kind_name.addition_kind_id
  union all
  select kinds.name from public.deduction_kinds as kinds where kinds.id = adjustment_kind_name.deduction_kind_id
$$;

do $$
declare
  definition text := pg_get_viewdef('private.pay_items'::regclass);
begin
  if strpos(definition, 'adjustments.reason AS title') = 0 then
    raise exception 'The view private.pay_items changed';
  end if;
  execute 'create or replace view private.pay_items as ' || replace(
    definition,
    'adjustments.reason AS title',
    'concat_ws('': '', private.adjustment_kind_name(adjustments.addition_kind_id, adjustments.deduction_kind_id), adjustments.reason) AS title'
  );
  execute 'create or replace view private.record_names as '
    || rtrim(pg_get_viewdef('private.record_names'::regclass), '; ')
    || ' union all select kinds.id, kinds.name from public.addition_kinds as kinds'
    || ' union all select kinds.id, kinds.name from public.deduction_kinds as kinds';
end
$$;

select private.patch_function('private.salary_items', array[
  [
    '      adjustments.reason, adjustments.amount, adjustments.created_at',
    '      concat_ws('': '', private.adjustment_kind_name(adjustments.addition_kind_id, adjustments.deduction_kind_id), adjustments.reason),
      adjustments.amount, adjustments.created_at'
  ]
]);

select private.patch_function('public.record_pay_adjustment', array[
  ['editing_key uuid DEFAULT NULL::uuid)', 'editing_key uuid DEFAULT NULL::uuid, kind_id uuid DEFAULT NULL::uuid)'],
  ['direction, amount, reason, occurred_on)', 'direction, amount, reason, occurred_on, addition_kind_id, deduction_kind_id)'],
  [
    '    record_pay_adjustment.occurred_on
  );',
    '    record_pay_adjustment.occurred_on,
    case when record_pay_adjustment.direction = ''addition'' then record_pay_adjustment.kind_id end,
    case when record_pay_adjustment.direction = ''deduction'' then record_pay_adjustment.kind_id end
  );'
  ]
], true);
select private.patch_function('public.record_salary_adjustment', array[
  ['editing_key uuid DEFAULT NULL::uuid)', 'editing_key uuid DEFAULT NULL::uuid, kind_id uuid DEFAULT NULL::uuid)'],
  ['direction, amount, reason, occurred_on)', 'direction, amount, reason, occurred_on, addition_kind_id, deduction_kind_id)'],
  [
    '    record_salary_adjustment.occurred_on
  );',
    '    record_salary_adjustment.occurred_on,
    case when record_salary_adjustment.direction = ''addition'' then record_salary_adjustment.kind_id end,
    case when record_salary_adjustment.direction = ''deduction'' then record_salary_adjustment.kind_id end
  );'
  ]
], true);

select private.patch_function('public.list_pay_adjustments', array[
  [
    'page_size integer DEFAULT 30)',
    'page_size integer DEFAULT 30, only_person_ids uuid[] DEFAULT ''{}''::uuid[], only_recorder_ids uuid[] DEFAULT ''{}''::uuid[], only_kind_ids uuid[] DEFAULT ''{}''::uuid[])'
  ],
  [', reason text, occurred_on date', ', kind_name text, reason text, occurred_on date'],
  [
    '      adjustments.*,
',
    '      adjustments.*,
      private.adjustment_kind_name(adjustments.addition_kind_id, adjustments.deduction_kind_id) as kind_name,
'
  ],
  ['    sorted.reason, sorted.occurred_on', '    sorted.kind_name, sorted.reason, sorted.occurred_on'],
  [
    '      or sorted.reason ilike',
    '      or sorted.kind_name ilike private.search_pattern(list_pay_adjustments.search)
      or sorted.reason ilike'
  ],
  [
    '    and (occurred_from is null',
    '    and (cardinality(only_person_ids) = 0 or sorted.worker_id = any (only_person_ids))
    and (cardinality(only_recorder_ids) = 0 or sorted.created_by = any (only_recorder_ids))
    and (
      cardinality(only_kind_ids) = 0
      or sorted.addition_kind_id = any (only_kind_ids)
      or sorted.deduction_kind_id = any (only_kind_ids)
    )
    and (occurred_from is null'
  ]
], true);
select private.patch_function('public.list_salary_adjustments', array[
  [
    'page_size integer DEFAULT 30)',
    'page_size integer DEFAULT 30, only_person_ids uuid[] DEFAULT ''{}''::uuid[], only_recorder_ids uuid[] DEFAULT ''{}''::uuid[], only_kind_ids uuid[] DEFAULT ''{}''::uuid[])'
  ],
  [', reason text, occurred_on date', ', kind_name text, reason text, occurred_on date'],
  [
    '      adjustments.*,
',
    '      adjustments.*,
      private.adjustment_kind_name(adjustments.addition_kind_id, adjustments.deduction_kind_id) as kind_name,
'
  ],
  ['sorted.amount, sorted.reason,', 'sorted.amount, sorted.kind_name, sorted.reason,'],
  ['sorted.staff_name, sorted.reason)', 'sorted.staff_name, sorted.kind_name, sorted.reason)'],
  [
    '    and (occurred_from is null',
    '    and (cardinality(only_person_ids) = 0 or sorted.staff_id = any (only_person_ids))
    and (cardinality(only_recorder_ids) = 0 or sorted.created_by = any (only_recorder_ids))
    and (
      cardinality(only_kind_ids) = 0
      or sorted.addition_kind_id = any (only_kind_ids)
      or sorted.deduction_kind_id = any (only_kind_ids)
    )
    and (occurred_from is null'
  ]
], true);

create function public.list_adjustment_people(brand_id uuid, of_staff boolean) returns table (
  id uuid, name text, is_recorder boolean
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if list_adjustment_people.of_staff then
    perform private.require_salaries(list_adjustment_people.brand_id);
  else
    perform private.require_brand(list_adjustment_people.brand_id, '{sewing,finance}');
  end if;

  return query
  with adjustments as (
    select workers.id as person_id, concat_ws(' · ', workers.code, workers.name) as person_name, pay.created_by
    from public.pay_adjustments as pay
    join public.workers on workers.id = pay.worker_id
    where not list_adjustment_people.of_staff and pay.brand_id = list_adjustment_people.brand_id
    union all
    select salaries.staff_id, private.staff_name(salaries.staff_id), adjusted.created_by
    from public.salary_adjustments as adjusted
    join public.staff_salaries as salaries on salaries.id = adjusted.staff_salary_id
    where list_adjustment_people.of_staff and adjusted.brand_id = list_adjustment_people.brand_id
  ), people as (
    select distinct adjustments.person_id, adjustments.person_name, false as records from adjustments
    union all
    select distinct adjustments.created_by, private.staff_name(adjustments.created_by), true
    from adjustments
    where adjustments.created_by is not null
  )
  select people.person_id, people.person_name, people.records
  from people
  order by people.records, lower(people.person_name);
end
$$;

select private.patch_function('private.wages_report', array[
  ['{payday,month,worker,document,advance}', '{payday,month,worker,document,advance,kind}'],
  [
    '  return query
  with slips as (',
    '  if wages_report.counted_by = ''kind'' then
    return query
    with extras as (
      select
        adjustments.direction, adjustments.addition_kind_id, adjustments.deduction_kind_id,
        adjustments.amount as wage_amount, 0::bigint as salary_amount
      from public.pay_adjustments as adjustments
      join public.wage_payments as slips on slips.id = adjustments.wage_payment_id
      where adjustments.brand_id = wages_report.brand_id
        and adjustments.voided_at is null
        and private.is_day_within(slips.pays_on, wages_report.from_day, wages_report.until_day)
        and (of_id is null or of_id = adjustments.worker_id)
      union all
      select adjusted.direction, adjusted.addition_kind_id, adjusted.deduction_kind_id, 0, adjusted.amount
      from public.salary_adjustments as adjusted
      join public.salary_payments as slips on slips.id = adjusted.salary_payment_id
      where adjusted.brand_id = wages_report.brand_id
        and adjusted.brand_id in (select private.salary_brand_ids())
        and adjusted.voided_at is null
        and private.is_day_within(slips.paid_on, wages_report.from_day, wages_report.until_day)
        and of_id is null
    ), named as (
      select
        extras.*,
        case extras.direction when ''addition'' then 1 else -1 end as sign,
        private.adjustment_kind_name(extras.addition_kind_id, extras.deduction_kind_id) as kind_name
      from extras
    )
    select
      concat_ws('':'', named.direction, coalesce(named.addition_kind_id, named.deduction_kind_id)),
      min(named.kind_name), null::text, null::date, named.direction::text, null::text, null::uuid,
      jsonb_build_object(
        ''times'', count(*),
        ''wage_extras'', sum(named.sign * named.wage_amount),
        ''salary_extras'', sum(named.sign * named.salary_amount),
        ''extras'', sum(named.sign * (named.wage_amount + named.salary_amount))
      )
    from named
    where concat_ws('' '', named.kind_name) ilike private.search_pattern(wages_report.search)
    group by named.direction, coalesce(named.addition_kind_id, named.deduction_kind_id);
    return;
  end if;

  return query
  with slips as ('
  ]
]);

select private.patch_function('private.profit_report', array[
  [
    '  ), grouped as (',
    '    union all
    select
      slips.pays_on, null, null, 0, 0, 0, 0, null, true, 0,
      case adjustments.direction when ''addition'' then adjustments.amount else -adjustments.amount end
    from public.pay_adjustments as adjustments
    join public.wage_payments as slips on slips.id = adjustments.wage_payment_id
    where is_whole
      and adjustments.brand_id = profit_report.brand_id
      and adjustments.voided_at is null
      and private.is_day_within(slips.pays_on, profit_report.from_day, profit_report.until_day)
  ), grouped as ('
  ]
]);

drop function private.patch_function;
revoke execute on all functions in schema private from public, anon;
revoke execute on function
  public.record_pay_adjustment, public.record_salary_adjustment,
  public.list_pay_adjustments, public.list_salary_adjustments, public.list_adjustment_people
from public, anon;
grant execute on function
  public.record_pay_adjustment, public.record_salary_adjustment,
  public.list_pay_adjustments, public.list_salary_adjustments, public.list_adjustment_people
to authenticated;
