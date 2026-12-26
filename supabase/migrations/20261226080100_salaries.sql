create type public.salary_line_kind as enum ('base', 'allowance', 'fixed_deduction', 'addition', 'deduction');
create type public.salary_status as enum ('unset', 'unpaid', 'paid');
create type public.salary_sort as enum ('name', 'amount');

create function private.salary_brand_ids() returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select private.owned_brand_ids()
  union
  select granted.brand_id
  from public.staff_permissions as granted
  join public.staff_brand_roles as assignment
    on assignment.staff_id = granted.staff_id and assignment.brand_id = granted.brand_id
  where granted.staff_id = (select private.current_staff_id())
    and granted.permission = 'view_salary'
    and assignment.role in ('admin', 'finance')
$$;

create function private.require_salaries(brand_id uuid) returns void
language plpgsql stable security definer set search_path = ''
as $$
begin
  if require_salaries.brand_id is null
    or require_salaries.brand_id not in (select private.salary_brand_ids()) then
    raise exception 'Salaries are closed' using errcode = '42501';
  end if;
end
$$;

create function private.change_salaries(brand_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_salaries(change_salaries.brand_id);
  perform private.require_permission(change_salaries.brand_id, 'view_salary');
end
$$;

alter table public.brand_settings
  add column pay_day smallint not null default 31 check (pay_day between 1 and 31);

create table public.staff_salaries (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  staff_id uuid not null references public.staff (id),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (id, brand_id),
  unique (brand_id, staff_id)
);

create index staff_salaries_staff_id_idx on public.staff_salaries (staff_id);
create index staff_salaries_created_by_idx on public.staff_salaries (created_by);

create table public.salary_components (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  staff_salary_id uuid not null,
  kind public.salary_line_kind not null check (kind in ('base', 'allowance', 'fixed_deduction')),
  label text check (length(trim(label)) between 1 and 60),
  amount bigint not null check (amount between 1 and 1000000000),
  starts_month date not null check (extract(day from starts_month) = 1),
  ends_month date check (ends_month >= starts_month and extract(day from ends_month) = 1),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (staff_salary_id, brand_id) references public.staff_salaries (id, brand_id),
  check ((kind = 'base') = (label is null))
);

create index salary_components_brand_id_idx on public.salary_components (brand_id);
create index salary_components_staff_salary_id_idx on public.salary_components (staff_salary_id, brand_id);
create index salary_components_created_by_idx on public.salary_components (created_by);

create table public.salary_payments (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  staff_salary_id uuid not null,
  month date not null check (extract(day from month) = 1),
  document_number text not null,
  base bigint not null check (base >= 0),
  allowances bigint not null check (allowances >= 0),
  fixed_deductions bigint not null check (fixed_deductions >= 0),
  additions bigint not null check (additions >= 0),
  deductions bigint not null check (deductions >= 0),
  repayment bigint not null check (repayment >= 0),
  balance_after bigint not null,
  amount bigint not null generated always as (
    base + allowances - fixed_deductions + additions - deductions - repayment
  ) stored check (amount >= 0),
  paid_on date not null,
  cash_account_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  foreign key (staff_salary_id, brand_id) references public.staff_salaries (id, brand_id),
  foreign key (cash_account_id, brand_id) references public.cash_accounts (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create unique index salary_payments_staff_salary_id_month_key on public.salary_payments (staff_salary_id, month)
where voided_at is null;
create index salary_payments_brand_id_month_idx on public.salary_payments (brand_id, month desc);
create index salary_payments_staff_salary_id_idx on public.salary_payments (staff_salary_id, brand_id);
create index salary_payments_cash_account_id_idx on public.salary_payments (cash_account_id, brand_id);
create index salary_payments_created_by_idx on public.salary_payments (created_by);
create index salary_payments_voided_by_idx on public.salary_payments (voided_by);

create table public.salary_payment_lines (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  salary_payment_id uuid not null,
  kind public.salary_line_kind not null,
  label text,
  amount bigint not null check (amount > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (salary_payment_id, brand_id) references public.salary_payments (id, brand_id)
);

create index salary_payment_lines_brand_id_idx on public.salary_payment_lines (brand_id);
create index salary_payment_lines_salary_payment_id_idx on public.salary_payment_lines (salary_payment_id, brand_id);
create index salary_payment_lines_created_by_idx on public.salary_payment_lines (created_by);

create table public.salary_adjustments (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  staff_salary_id uuid not null,
  direction public.pay_direction not null,
  amount bigint not null check (amount between 1 and 1000000000),
  reason text not null check (length(trim(reason)) between 1 and 200),
  occurred_on date not null,
  salary_payment_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  foreign key (staff_salary_id, brand_id) references public.staff_salaries (id, brand_id),
  foreign key (salary_payment_id, brand_id) references public.salary_payments (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2)),
  check (voided_at is null or salary_payment_id is null)
);

create index salary_adjustments_brand_id_occurred_on_idx on public.salary_adjustments (brand_id, occurred_on desc);
create index salary_adjustments_staff_salary_id_idx on public.salary_adjustments (staff_salary_id, brand_id);
create index salary_adjustments_salary_payment_id_idx on public.salary_adjustments (salary_payment_id, brand_id);
create index salary_adjustments_created_by_idx on public.salary_adjustments (created_by);
create index salary_adjustments_voided_by_idx on public.salary_adjustments (voided_by);

alter table public.cash_advance_movements
  alter column worker_id drop not null,
  add column staff_salary_id uuid,
  add column salary_payment_id uuid,
  add foreign key (staff_salary_id, brand_id) references public.staff_salaries (id, brand_id),
  add foreign key (salary_payment_id, brand_id) references public.salary_payments (id, brand_id),
  add constraint cash_advance_movements_one_person_check check (num_nonnulls(worker_id, staff_salary_id) = 1),
  add constraint cash_advance_movements_own_slip_check check (
    (wage_payment_id is null or worker_id is not null)
    and (salary_payment_id is null or staff_salary_id is not null)
    and num_nonnulls(cash_account_id, salary_payment_id) <= 1
  ),
  add constraint cash_advance_movements_staff_cash_check check (
    staff_salary_id is null or kind <> 'advance' or cash_account_id is not null
  );

create index cash_advance_movements_staff_salary_id_idx on public.cash_advance_movements (staff_salary_id, brand_id);
create index cash_advance_movements_salary_payment_id_idx on public.cash_advance_movements (salary_payment_id, brand_id);

alter table public.staff_salaries enable row level security;
alter table public.salary_components enable row level security;
alter table public.salary_payments enable row level security;
alter table public.salary_payment_lines enable row level security;
alter table public.salary_adjustments enable row level security;

grant select on
  public.staff_salaries,
  public.salary_components,
  public.salary_payments,
  public.salary_payment_lines,
  public.salary_adjustments
to authenticated;

revoke execute on function private.salary_brand_ids() from public, anon;
grant execute on function private.salary_brand_ids() to authenticated;

create policy "salary readers read the salaries of their brands" on public.staff_salaries for select to authenticated
using (brand_id in (select private.salary_brand_ids()));
create policy "salary readers read the salary parts of their brands" on public.salary_components for select to authenticated
using (brand_id in (select private.salary_brand_ids()));
create policy "salary readers read the salary slips of their brands" on public.salary_payments for select to authenticated
using (brand_id in (select private.salary_brand_ids()));
create policy "salary readers read the slip lines of their brands" on public.salary_payment_lines for select to authenticated
using (brand_id in (select private.salary_brand_ids()));
create policy "salary readers read the salary adjustments of their brands" on public.salary_adjustments for select to authenticated
using (brand_id in (select private.salary_brand_ids()));

alter policy "payers read cash advances of their brands" on public.cash_advance_movements
using (
  case when staff_salary_id is null
    then brand_id in (select private.brand_ids_with_role('{sewing,finance}'))
    else brand_id in (select private.salary_brand_ids())
  end
);
alter policy "owners and finance read the cash of their brands" on public.cash_movements
using (
  brand_id in (select private.money_brand_ids())
  and (
    source_type not in ('salary_payment', 'staff_cash_advance')
    or brand_id in (select private.salary_brand_ids())
  )
);

create or replace function private.write_audit_log() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  old_row jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  new_row jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  current_row jsonb := coalesce(new_row, old_row);
  before_data jsonb := old_row;
  after_data jsonb := new_row;
  entry_brand_id uuid;
  entry_company_id uuid;
  used_permission_id uuid := nullif(current_setting('app.permission_id', true), '')::uuid;
begin
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(key, old_row -> key), jsonb_object_agg(key, new_row -> key)
    into before_data, after_data
    from jsonb_object_keys(new_row) as key
    where old_row -> key is distinct from new_row -> key;

    if after_data is null then
      return null;
    end if;

    if tg_nargs > 1 then
      before_data := before_data || jsonb_build_object(tg_argv[1], old_row -> tg_argv[1]);
      after_data := after_data || jsonb_build_object(tg_argv[1], new_row -> tg_argv[1]);
    end if;
  end if;

  entry_brand_id := case
    when tg_table_name = 'brands' then current_row ->> 'id'
    else current_row ->> 'brand_id'
  end::uuid;

  entry_company_id := coalesce(
    case when tg_table_name = 'companies' then current_row ->> 'id' else current_row ->> 'company_id' end::uuid,
    (select brands.company_id from public.brands where brands.id = entry_brand_id)
  );

  insert into public.audit_log (
    company_id,
    brand_id,
    table_name,
    record_id,
    parent_id,
    document_number,
    action,
    before_data,
    after_data,
    staff_id,
    device,
    app_version,
    reason,
    permission_id,
    permission_granted_by
  ) values (
    entry_company_id,
    entry_brand_id,
    tg_table_name,
    coalesce(current_row ->> 'id', current_row ->> 'staff_id', current_row ->> 'brand_id')::uuid,
    (
      select (current_row ->> parent.column_name)::uuid
      from regexp_split_to_table(tg_argv[0], ',') with ordinality as parent (column_name, place)
      where current_row ->> parent.column_name is not null
      order by parent.place
      limit 1
    ),
    current_row ->> 'document_number',
    private.audit_action_for(tg_op, tg_table_name, old_row, new_row),
    before_data,
    after_data,
    private.current_staff_id(),
    private.request_header('x-device'),
    private.request_header('x-app-version'),
    nullif(current_setting('app.reason', true), ''),
    used_permission_id,
    (select granted_by from public.staff_permissions where id = used_permission_id)
  );

  return null;
end
$$;

create trigger write_audit_log after insert or update or delete on public.staff_salaries
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.salary_components
for each row execute function private.write_audit_log('staff_salary_id');
create trigger write_audit_log after insert or update or delete on public.salary_payments
for each row execute function private.write_audit_log('staff_salary_id');
create trigger write_audit_log after insert or update or delete on public.salary_payment_lines
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.salary_adjustments
for each row execute function private.write_audit_log('staff_salary_id');
create or replace trigger write_audit_log after insert or update or delete on public.cash_advance_movements
for each row execute function private.write_audit_log('worker_id,staff_salary_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('cash_advance_movements', 'staff_salary_id', 'view_salary'),
  ('cash_advance_movements', 'salary_payment_id', 'view_salary'),
  ('salary_components', 'staff_salary_id', 'view_salary'),
  ('salary_payments', 'staff_salary_id', 'view_salary'),
  ('salary_payment_lines', 'salary_payment_id', 'view_salary'),
  ('salary_adjustments', 'staff_salary_id', 'view_salary'),
  ('salary_adjustments', 'salary_payment_id', 'view_salary'),
  ('salary_components', 'label', 'view_salary'),
  ('salary_components', 'amount', 'view_salary'),
  ('salary_payments', 'base', 'view_salary'),
  ('salary_payments', 'allowances', 'view_salary'),
  ('salary_payments', 'fixed_deductions', 'view_salary'),
  ('salary_payments', 'additions', 'view_salary'),
  ('salary_payments', 'deductions', 'view_salary'),
  ('salary_payments', 'repayment', 'view_salary'),
  ('salary_payments', 'balance_after', 'view_salary'),
  ('salary_payments', 'amount', 'view_salary'),
  ('salary_payment_lines', 'label', 'view_salary'),
  ('salary_payment_lines', 'amount', 'view_salary'),
  ('salary_adjustments', 'amount', 'view_salary'),
  ('salary_adjustments', 'reason', 'view_salary');

alter table private.draft_forms add column permission public.staff_permission;
insert into private.draft_forms (form_name, roles, permission) values
  ('salary_components', '{finance}', 'view_salary'),
  ('salary_adjustment', '{finance}', 'view_salary'),
  ('staff_cash_advance', '{finance}', 'view_salary');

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

drop function public.my_brands();

create function public.my_brands() returns table (
  id uuid,
  name text,
  subdomain text,
  primary_color text,
  session_timeout_minutes integer,
  is_owner boolean,
  roles public.staff_role[],
  permissions public.staff_permission[]
)
language sql stable set search_path = ''
as $$
  select
    brands.id,
    brands.name,
    brands.subdomain,
    settings.primary_color,
    settings.session_timeout_minutes,
    brands.id in (select private.owned_brand_ids()),
    array(
      select assignment.role
      from public.staff_brand_roles as assignment
      where assignment.brand_id = brands.id
        and assignment.staff_id = (select private.current_staff_id())
      order by assignment.role
    ),
    array(
      select granted.permission
      from public.staff_permissions as granted
      where granted.brand_id = brands.id
        and granted.staff_id = (select private.current_staff_id())
      order by granted.permission
    )
  from public.brands
  left join public.brand_settings as settings on settings.brand_id = brands.id
  where brands.archived_at is null
    and brands.id in (select private.accessible_brand_ids())
  order by brands.name
$$;

create function private.cash_balance(cash_account_id uuid) returns bigint
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(movements.amount), 0)::bigint
  from public.cash_movements as movements
  join public.cash_accounts as accounts on accounts.id = movements.cash_account_id
  where movements.cash_account_id = cash_balance.cash_account_id
    and accounts.brand_id in (select private.money_brand_ids())
$$;

create or replace function public.list_cash_accounts(
  brand_id uuid,
  search text default '',
  only_kinds public.cash_account_kind[] default '{}',
  only_statuses public.master_status[] default '{}',
  sort public.cash_account_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  kind public.cash_account_kind,
  location_name text,
  balance bigint,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      accounts.*,
      case when sort = 'newest' then -extract(epoch from accounts.created_at) else 0 end as number_key,
      lower(accounts.name) as text_key
    from public.cash_accounts as accounts
    where accounts.brand_id = list_cash_accounts.brand_id
  )
  select
    sorted.id,
    sorted.name,
    sorted.kind,
    (select locations.name from public.locations where locations.id = sorted.location_id),
    case when sorted.brand_id in (select private.money_brand_ids()) then private.cash_balance(sorted.id) end,
    sorted.archived_at
  from sorted
  where sorted.name ilike private.search_pattern(list_cash_accounts.search)
    and (cardinality(only_kinds) = 0 or sorted.kind = any (only_kinds))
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

create function private.this_month() returns date
language sql stable set search_path = ''
as $$ select date_trunc('month', now() at time zone 'Asia/Jakarta')::date $$;

create function private.salary_due_on(brand_id uuid, month date) returns date
language sql stable security definer set search_path = ''
as $$
  select least(
    salary_due_on.month + settings.pay_day - 1,
    (salary_due_on.month + interval '1 month - 1 day')::date
  )
  from public.brand_settings as settings
  where settings.brand_id = salary_due_on.brand_id
$$;

create function private.staff_advance_balance(staff_salary_id uuid) returns bigint
language sql stable set search_path = ''
as $$
  select coalesce(sum(
    case when movements.kind in ('opening', 'advance') then movements.amount else -movements.amount end
  ), 0)::bigint
  from public.cash_advance_movements as movements
  where movements.staff_salary_id = staff_advance_balance.staff_salary_id and movements.voided_at is null
$$;

create function private.salary_items(brand_id uuid, month date) returns table (
  staff_salary_id uuid,
  kind public.salary_line_kind,
  id uuid,
  label text,
  amount bigint,
  recorded_at timestamptz,
  fits boolean
)
language sql stable set search_path = ''
as $$
  with due as (
    select
      components.staff_salary_id, components.kind, components.id, components.label, components.amount,
      components.created_at as recorded_at
    from public.salary_components as components
    where components.brand_id = salary_items.brand_id
      and components.starts_month <= salary_items.month
      and (components.ends_month is null or components.ends_month > salary_items.month)
    union all
    select
      adjustments.staff_salary_id, adjustments.direction::text::public.salary_line_kind, adjustments.id,
      adjustments.reason, adjustments.amount, adjustments.created_at
    from public.salary_adjustments as adjustments
    where adjustments.brand_id = salary_items.brand_id
      and adjustments.salary_payment_id is null
      and adjustments.voided_at is null
      and adjustments.occurred_on < salary_items.month + interval '1 month'
  )
  select
    due.staff_salary_id, due.kind, due.id, due.label, due.amount, due.recorded_at,
    due.kind <> 'deduction'
      or sum(due.amount) filter (where due.kind = 'deduction')
        over (partition by due.staff_salary_id order by due.recorded_at, due.amount, due.id)
      <= sum(case due.kind when 'deduction' then 0 when 'fixed_deduction' then -due.amount else due.amount end)
        over (partition by due.staff_salary_id)
  from due
$$;

create function private.open_salaries(brand_id uuid, month date) returns table (
  staff_salary_id uuid,
  base bigint,
  allowances bigint,
  fixed_deductions bigint,
  additions bigint,
  deductions bigint,
  waiting_deductions bigint,
  net bigint,
  balance bigint,
  repayment bigint
)
language sql stable set search_path = ''
as $$
  with lines as (
    select
      items.staff_salary_id,
      coalesce(sum(items.amount) filter (where items.kind = 'base'), 0)::bigint as base,
      coalesce(sum(items.amount) filter (where items.kind = 'allowance'), 0)::bigint as allowances,
      coalesce(sum(items.amount) filter (where items.kind = 'fixed_deduction'), 0)::bigint as fixed_deductions,
      coalesce(sum(items.amount) filter (where items.kind = 'addition'), 0)::bigint as additions,
      coalesce(sum(items.amount) filter (where items.kind = 'deduction' and items.fits), 0)::bigint as deductions,
      coalesce(sum(items.amount) filter (where not items.fits), 0)::bigint as waiting_deductions
    from private.salary_items(open_salaries.brand_id, open_salaries.month) as items
    group by items.staff_salary_id
  )
  select
    lines.staff_salary_id, lines.base, lines.allowances, lines.fixed_deductions, lines.additions, lines.deductions,
    lines.waiting_deductions, totals.net, totals.balance,
    least(
      coalesce(
        (
          select last_slip.repayment
          from public.salary_payments as last_slip
          where last_slip.staff_salary_id = lines.staff_salary_id and last_slip.voided_at is null
          order by last_slip.month desc
          limit 1
        ),
        0
      ),
      greatest(totals.balance, 0),
      totals.net
    )
  from lines
  cross join lateral (
    select
      lines.base + lines.allowances - lines.fixed_deductions + lines.additions - lines.deductions as net,
      private.staff_advance_balance(lines.staff_salary_id) as balance
  ) as totals
  where lines.base + lines.allowances + lines.additions > 0
$$;

create function private.open_staff_salary(brand_id uuid, staff_id uuid) returns uuid
language plpgsql set search_path = ''
as $$
declare
  salary_id uuid;
begin
  if not exists (
    select from public.staff
    join public.brands on brands.company_id = staff.company_id
    where staff.id = open_staff_salary.staff_id and brands.id = open_staff_salary.brand_id
  ) then
    raise exception 'This staff member belongs to another company' using errcode = '42501';
  end if;
  insert into public.staff_salaries (brand_id, staff_id)
  values (open_staff_salary.brand_id, open_staff_salary.staff_id)
  on conflict on constraint staff_salaries_brand_id_staff_id_key do nothing;
  select salaries.id into strict salary_id
  from public.staff_salaries as salaries
  where salaries.brand_id = open_staff_salary.brand_id and salaries.staff_id = open_staff_salary.staff_id
  for update;
  return salary_id;
end
$$;

create function public.save_salary_components(
  brand_id uuid,
  staff_id uuid,
  starts_month date,
  components jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  salary_id uuid;
  kept_ids uuid[];
  earned bigint;
  taken bigint;
  bases integer;
begin
  perform private.change_salaries(save_salary_components.brand_id);
  if save_salary_components.starts_month is null
    or extract(day from save_salary_components.starts_month) <> 1
    or save_salary_components.starts_month not between
      private.this_month() - interval '12 months' and private.this_month() + interval '12 months' then
    raise exception 'Salary parts start on the first day of a month near today' using errcode = 'SL001';
  end if;

  select
    coalesce(sum(wanted.amount) filter (where wanted.kind <> 'fixed_deduction'), 0),
    coalesce(sum(wanted.amount) filter (where wanted.kind = 'fixed_deduction'), 0),
    count(*) filter (where wanted.kind = 'base')
  into earned, taken, bases
  from jsonb_to_recordset(save_salary_components.components)
    as wanted (kind public.salary_line_kind, label text, amount bigint);
  if bases > 1 then
    raise exception 'A salary has one base' using errcode = 'SL004';
  end if;
  if taken > earned then
    raise exception 'The fixed deductions are more than the salary' using errcode = 'SL003';
  end if;

  salary_id := private.open_staff_salary(save_salary_components.brand_id, save_salary_components.staff_id);

  select coalesce(array_agg(kept.id), '{}') into kept_ids
  from (
    select
      current_part.id, current_part.kind, current_part.label, current_part.amount,
      row_number() over (partition by current_part.kind, current_part.label, current_part.amount) as copy
    from public.salary_components as current_part
    where current_part.staff_salary_id = salary_id
      and current_part.starts_month <= save_salary_components.starts_month
      and current_part.ends_month is null
  ) as kept
  join (
    select
      typed.kind, private.clean_text(typed.label) as label, typed.amount,
      row_number() over (partition by typed.kind, private.clean_text(typed.label), typed.amount) as copy
    from jsonb_to_recordset(save_salary_components.components)
      as typed (kind public.salary_line_kind, label text, amount bigint)
  ) as wanted
    on (wanted.kind, wanted.amount, wanted.copy) = (kept.kind, kept.amount, kept.copy)
    and wanted.label is not distinct from kept.label;

  update public.salary_components as ended
  set ends_month = greatest(ended.starts_month, save_salary_components.starts_month)
  where ended.staff_salary_id = salary_id
    and (ended.ends_month is null or ended.ends_month > greatest(ended.starts_month, save_salary_components.starts_month))
    and ended.id <> all (kept_ids);

  insert into public.salary_components (brand_id, staff_salary_id, kind, label, amount, starts_month)
  select
    save_salary_components.brand_id, salary_id, wanted.kind, wanted.label, wanted.amount,
    save_salary_components.starts_month
  from (
    select
      typed.kind, private.clean_text(typed.label) as label, typed.amount,
      row_number() over (partition by typed.kind, private.clean_text(typed.label), typed.amount) as copy
    from jsonb_to_recordset(save_salary_components.components)
      as typed (kind public.salary_line_kind, label text, amount bigint)
  ) as wanted
  where wanted.copy > (
    select count(*) from public.salary_components as kept
    where kept.id = any (kept_ids)
      and kept.kind = wanted.kind
      and kept.amount = wanted.amount
      and kept.label is not distinct from wanted.label
  );

  perform private.finish_draft(save_salary_components.draft_id, save_salary_components.editing_key);
end
$$;

create function public.record_salary_adjustment(
  brand_id uuid,
  staff_id uuid,
  direction public.pay_direction,
  amount bigint,
  reason text,
  occurred_on date,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.change_salaries(record_salary_adjustment.brand_id);
  perform private.require_past(record_salary_adjustment.occurred_on);
  insert into public.salary_adjustments (brand_id, staff_salary_id, direction, amount, reason, occurred_on)
  values (
    record_salary_adjustment.brand_id,
    private.open_staff_salary(record_salary_adjustment.brand_id, record_salary_adjustment.staff_id),
    record_salary_adjustment.direction,
    record_salary_adjustment.amount,
    trim(record_salary_adjustment.reason),
    record_salary_adjustment.occurred_on
  );
  perform private.finish_draft(record_salary_adjustment.draft_id, record_salary_adjustment.editing_key);
end
$$;

create function private.lock_staff_salary(staff_salary_id uuid) returns void
language sql set search_path = ''
as $$ select from public.staff_salaries as salaries where salaries.id = lock_staff_salary.staff_salary_id for update $$;

create function public.void_salary_adjustment(salary_adjustment_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  adjustment public.salary_adjustments;
  given_reason text;
begin
  select * into adjustment from public.salary_adjustments as adjustments
  where adjustments.id = void_salary_adjustment.salary_adjustment_id;
  perform private.change_salaries(adjustment.brand_id);
  perform private.lock_staff_salary(adjustment.staff_salary_id);
  select * into adjustment from public.salary_adjustments as adjustments
  where adjustments.id = void_salary_adjustment.salary_adjustment_id for update;
  if adjustment.voided_at is not null then
    raise exception 'This was already voided' using errcode = 'WP005';
  end if;
  if adjustment.salary_payment_id is not null then
    raise exception 'This is already on a salary slip' using errcode = 'WP001';
  end if;
  given_reason := private.require_reason(void_salary_adjustment.reason);
  update public.salary_adjustments as current_adjustment set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_adjustment.id = adjustment.id;
end
$$;

create function public.record_staff_cash_advance(
  brand_id uuid,
  staff_id uuid,
  kind public.cash_advance_kind,
  amount bigint,
  occurred_on date,
  cash_account_id uuid default null,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  salary_id uuid;
  new_id uuid := gen_random_uuid();
  new_number text;
  moves_cash boolean := record_staff_cash_advance.kind in ('advance', 'repayment');
begin
  perform private.change_salaries(record_staff_cash_advance.brand_id);
  if not moves_cash and record_staff_cash_advance.brand_id not in (select private.owned_brand_ids()) then
    raise exception 'Only an owner does this' using errcode = '42501';
  end if;
  perform private.require_past(record_staff_cash_advance.occurred_on);
  if moves_cash and record_staff_cash_advance.cash_account_id is null then
    raise exception 'The money moves through a cash account' using errcode = 'WP004';
  end if;
  salary_id := private.open_staff_salary(record_staff_cash_advance.brand_id, record_staff_cash_advance.staff_id);
  if record_staff_cash_advance.kind in ('repayment', 'write_off')
    and record_staff_cash_advance.amount > private.staff_advance_balance(salary_id) then
    raise exception 'This is more than what is still owed' using errcode = 'WP003';
  end if;
  if moves_cash then
    new_number := private.next_document_number(record_staff_cash_advance.brand_id, 'cash_advance');
  end if;

  insert into public.cash_advance_movements (
    id, brand_id, staff_salary_id, kind, amount, occurred_on, document_number, note, cash_account_id
  )
  values (
    new_id,
    record_staff_cash_advance.brand_id,
    salary_id,
    record_staff_cash_advance.kind,
    record_staff_cash_advance.amount,
    record_staff_cash_advance.occurred_on,
    new_number,
    private.clean_text(record_staff_cash_advance.note),
    case when moves_cash then record_staff_cash_advance.cash_account_id end
  );
  if moves_cash then
    perform private.move_cash(
      record_staff_cash_advance.brand_id,
      record_staff_cash_advance.cash_account_id,
      case when record_staff_cash_advance.kind = 'advance' then -1 else 1 end * record_staff_cash_advance.amount,
      record_staff_cash_advance.occurred_on,
      new_number,
      'staff_cash_advance',
      new_id
    );
  end if;
  perform private.finish_draft(record_staff_cash_advance.draft_id, record_staff_cash_advance.editing_key);
end
$$;

create function public.void_staff_cash_advance(cash_advance_movement_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  movement public.cash_advance_movements;
  given_reason text;
begin
  select * into movement from public.cash_advance_movements as movements
  where movements.id = void_staff_cash_advance.cash_advance_movement_id and movements.staff_salary_id is not null;
  perform private.change_salaries(movement.brand_id);
  perform private.lock_staff_salary(movement.staff_salary_id);
  select * into movement from public.cash_advance_movements as movements
  where movements.id = void_staff_cash_advance.cash_advance_movement_id for update;

  if movement.voided_at is not null then
    raise exception 'This was already voided' using errcode = 'WP005';
  end if;
  if movement.salary_payment_id is not null then
    raise exception 'This is already on a salary slip' using errcode = 'WP001';
  end if;
  if movement.kind = 'write_off' and movement.brand_id not in (select private.owned_brand_ids()) then
    raise exception 'Only an owner does this' using errcode = '42501';
  end if;
  if movement.kind in ('opening', 'advance')
    and movement.amount > private.staff_advance_balance(movement.staff_salary_id) then
    raise exception 'A part of this was already paid back' using errcode = 'WP006';
  end if;
  given_reason := private.require_reason(void_staff_cash_advance.reason);

  update public.cash_advance_movements as current_movement set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_movement.id = movement.id;
  perform private.reverse_cash('staff_cash_advance', movement.id);
end
$$;

create function private.pay_salary(
  staff_salary_id uuid,
  month date,
  repayment bigint,
  cash_account_id uuid,
  paid_on date
) returns bigint
language plpgsql set search_path = ''
as $$
declare
  slip public.salary_payments;
  salary_brand_id uuid;
  line record;
begin
  select salaries.brand_id into salary_brand_id
  from public.staff_salaries as salaries where salaries.id = pay_salary.staff_salary_id for update;
  if exists (
    select from public.salary_payments as payments
    where payments.staff_salary_id = pay_salary.staff_salary_id
      and payments.month = pay_salary.month
      and payments.voided_at is null
  ) then
    raise exception 'This salary was already paid' using errcode = 'WP011';
  end if;
  select * into line from private.open_salaries(salary_brand_id, pay_salary.month) as lines
  where lines.staff_salary_id = pay_salary.staff_salary_id;
  if not found then
    raise exception 'There is nothing to pay' using errcode = 'WP010';
  end if;
  if pay_salary.repayment > greatest(line.balance, 0) then
    raise exception 'This is more than what is still owed' using errcode = 'WP003';
  end if;
  if pay_salary.repayment > line.net then
    raise exception 'This is more than the salary' using errcode = 'SL002';
  end if;
  if pay_salary.repayment < line.net and pay_salary.cash_account_id is null then
    raise exception 'A salary is paid from a cash account' using errcode = 'WP004';
  end if;

  insert into public.salary_payments (
    brand_id, staff_salary_id, month, document_number, base, allowances, fixed_deductions, additions, deductions,
    repayment, balance_after, paid_on, cash_account_id
  )
  values (
    salary_brand_id, pay_salary.staff_salary_id, pay_salary.month,
    private.next_document_number(salary_brand_id, 'payment_slip'),
    line.base, line.allowances, line.fixed_deductions, line.additions, line.deductions,
    pay_salary.repayment, line.balance - pay_salary.repayment, pay_salary.paid_on,
    case when pay_salary.repayment < line.net then pay_salary.cash_account_id end
  )
  returning * into slip;

  insert into public.salary_payment_lines (brand_id, salary_payment_id, kind, label, amount)
  select salary_brand_id, slip.id, items.kind, items.label, items.amount
  from private.salary_items(salary_brand_id, pay_salary.month) as items
  where items.staff_salary_id = pay_salary.staff_salary_id and items.fits;
  update public.salary_adjustments as adjustments set salary_payment_id = slip.id
  from private.salary_items(salary_brand_id, pay_salary.month) as items
  where items.id = adjustments.id and items.fits and adjustments.staff_salary_id = pay_salary.staff_salary_id;

  if slip.repayment > 0 then
    insert into public.cash_advance_movements (
      brand_id, staff_salary_id, kind, amount, occurred_on, salary_payment_id
    )
    values (salary_brand_id, slip.staff_salary_id, 'repayment', slip.repayment, slip.paid_on, slip.id);
  end if;
  if slip.amount > 0 then
    perform private.move_cash(
      salary_brand_id, slip.cash_account_id, -slip.amount, slip.paid_on, slip.document_number,
      'salary_payment', slip.id
    );
  end if;
  return slip.amount;
end
$$;

create function public.pay_salaries(
  brand_id uuid,
  month date,
  payments jsonb,
  cash_account_id uuid,
  paid_on date,
  expected_total bigint
) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  payment record;
  total bigint := 0;
  people integer := 0;
begin
  perform private.change_salaries(pay_salaries.brand_id);
  perform private.require_past(pay_salaries.paid_on);
  if pay_salaries.month is null
    or extract(day from pay_salaries.month) <> 1
    or pay_salaries.month > private.this_month() then
    raise exception 'Salaries are paid for this month or an earlier one' using errcode = 'SL001';
  end if;

  for payment in
    select salaries.id, greatest(coalesce(typed.repayment, 0), 0) as repayment
    from jsonb_to_recordset(pay_salaries.payments) as typed (staff_id uuid, repayment bigint)
    join public.staff_salaries as salaries
      on salaries.staff_id = typed.staff_id and salaries.brand_id = pay_salaries.brand_id
    order by salaries.id
  loop
    total := total + private.pay_salary(
      payment.id, pay_salaries.month, payment.repayment, pay_salaries.cash_account_id, pay_salaries.paid_on
    );
    people := people + 1;
  end loop;

  if people = 0 or people <> jsonb_array_length(pay_salaries.payments) then
    raise exception 'There is nothing to pay' using errcode = 'WP010';
  end if;
  if total is distinct from pay_salaries.expected_total then
    raise exception 'The salaries changed while they were being paid' using errcode = 'SL005';
  end if;
  return people;
end
$$;

create function public.void_salary_payment(salary_payment_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  slip public.salary_payments;
  given_reason text;
begin
  select * into slip from public.salary_payments as slips where slips.id = void_salary_payment.salary_payment_id;
  perform private.change_salaries(slip.brand_id);
  perform private.lock_staff_salary(slip.staff_salary_id);
  select * into slip from public.salary_payments as slips
  where slips.id = void_salary_payment.salary_payment_id for update;
  if slip.voided_at is not null then
    raise exception 'This slip was already voided' using errcode = 'WP005';
  end if;
  given_reason := private.require_reason(void_salary_payment.reason);

  update public.cash_advance_movements as movements set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where movements.salary_payment_id = slip.id;
  update public.salary_adjustments as adjustments set salary_payment_id = null
  where adjustments.salary_payment_id = slip.id;
  update public.salary_payments as current_slip set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_slip.id = slip.id;
  perform private.reverse_cash('salary_payment', slip.id);
end
$$;

create function public.set_pay_day(brand_id uuid, pay_day integer) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.change_salaries(set_pay_day.brand_id);
  update public.brand_settings as settings set pay_day = set_pay_day.pay_day
  where settings.brand_id = set_pay_day.brand_id and settings.pay_day <> set_pay_day.pay_day;
end
$$;

create function private.count_late_salaries(brand_id uuid, month date) returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*)::integer
  from private.open_salaries(count_late_salaries.brand_id, count_late_salaries.month) as lines
  join public.staff_salaries as salaries on salaries.id = lines.staff_salary_id
  join public.staff on staff.id = salaries.staff_id
  where staff.status = 'active'
    and not exists (
      select from public.salary_payments as payments
      where payments.staff_salary_id = lines.staff_salary_id
        and payments.month = count_late_salaries.month
        and payments.voided_at is null
    )
$$;

create function private.last_salary_month(brand_id uuid, on_day date) returns date
language sql stable security definer set search_path = ''
as $$
  select case
    when private.salary_due_on(last_salary_month.brand_id, private.this_month()) <= last_salary_month.on_day
    then private.this_month()
    else (private.this_month() - interval '1 month')::date
  end
$$;

create function public.get_salary_month(brand_id uuid) returns table (month date, due_on date, pay_day smallint)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
  chosen date := private.last_salary_month(get_salary_month.brand_id, today - 1);
begin
  perform private.require_salaries(get_salary_month.brand_id);
  if private.count_late_salaries(get_salary_month.brand_id, chosen) = 0 then
    chosen := private.last_salary_month(get_salary_month.brand_id, today + 7);
  end if;
  return query
  select chosen, private.salary_due_on(get_salary_month.brand_id, chosen), settings.pay_day
  from public.brand_settings as settings
  where settings.brand_id = get_salary_month.brand_id;
end
$$;

create function public.list_salaries(
  brand_id uuid,
  month date,
  search text default '',
  only_statuses public.salary_status[] default '{}',
  only_location_ids uuid[] default '{}',
  sort public.salary_sort default 'name',
  only_staff_id uuid default null
) returns table (
  staff_id uuid,
  staff_name text,
  is_closed boolean,
  status public.salary_status,
  salary_payment_id uuid,
  document_number text,
  paid_on date,
  base bigint,
  allowances bigint,
  fixed_deductions bigint,
  additions bigint,
  deductions bigint,
  waiting_deductions bigint,
  repayment bigint,
  balance bigint,
  amount bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_salaries(list_salaries.brand_id);

  return query
  with lines as (
    select
      staff.id as staff_id,
      coalesce(staff.full_name, staff.username) as staff_name,
      staff.username,
      staff.status = 'closed' as is_closed,
      (case
        when slips.id is not null then 'paid'
        when open_lines.staff_salary_id is not null then 'unpaid'
        else 'unset'
      end)::public.salary_status as status,
      slips.id as salary_payment_id,
      slips.document_number,
      slips.paid_on,
      coalesce(slips.base, open_lines.base, 0) as base,
      coalesce(slips.allowances, open_lines.allowances, 0) as allowances,
      coalesce(slips.fixed_deductions, open_lines.fixed_deductions, 0) as fixed_deductions,
      coalesce(slips.additions, open_lines.additions, 0) as additions,
      coalesce(slips.deductions, open_lines.deductions, 0) as deductions,
      case when slips.id is null then coalesce(open_lines.waiting_deductions, 0) else 0 end as waiting_deductions,
      coalesce(slips.repayment, open_lines.repayment, 0) as repayment,
      coalesce(private.staff_advance_balance(salaries.id), 0) as balance,
      coalesce(slips.amount, open_lines.net - open_lines.repayment, 0) as amount
    from public.staff
    join public.brands on brands.company_id = staff.company_id
    left join public.staff_salaries as salaries
      on salaries.staff_id = staff.id and salaries.brand_id = brands.id
    left join public.salary_payments as slips
      on slips.staff_salary_id = salaries.id and slips.month = list_salaries.month and slips.voided_at is null
    left join private.open_salaries(list_salaries.brand_id, list_salaries.month) as open_lines
      on open_lines.staff_salary_id = salaries.id
    where brands.id = list_salaries.brand_id
      and case
        when list_salaries.only_staff_id is not null then staff.id = list_salaries.only_staff_id
        else slips.id is not null
          or open_lines.staff_salary_id is not null
          or staff.status = 'active' and exists (
            select from public.staff_brand_roles as roles
            where roles.staff_id = staff.id and roles.brand_id = brands.id
          )
      end
  )
  select
    lines.staff_id, lines.staff_name, lines.is_closed, lines.status, lines.salary_payment_id, lines.document_number,
    lines.paid_on, lines.base, lines.allowances, lines.fixed_deductions, lines.additions, lines.deductions,
    lines.waiting_deductions, lines.repayment, lines.balance, lines.amount
  from lines
  where (
      lines.staff_name ilike private.search_pattern(list_salaries.search)
      or lines.username ilike private.search_pattern(list_salaries.search)
    )
    and (cardinality(only_statuses) = 0 or lines.status = any (only_statuses))
    and (
      cardinality(only_location_ids) = 0
      or exists (
        select from public.staff_locations as places
        where places.staff_id = lines.staff_id and places.location_id = any (only_location_ids)
      )
    )
  order by
    case when sort = 'amount' then -lines.amount else 0 end, lower(lines.staff_name), lines.staff_id;
end
$$;

create function public.list_salary_items(brand_id uuid, staff_id uuid, month date) returns table (
  id uuid,
  kind public.salary_line_kind,
  label text,
  amount bigint,
  fits boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_salaries(list_salary_items.brand_id);
  return query
  select items.id, items.kind, items.label, items.amount, items.fits
  from private.salary_items(list_salary_items.brand_id, list_salary_items.month) as items
  join public.staff_salaries as salaries on salaries.id = items.staff_salary_id
  where salaries.staff_id = list_salary_items.staff_id
  order by items.kind, items.recorded_at, items.label, items.id;
end
$$;

create function public.get_staff_salary(brand_id uuid, staff_id uuid) returns table (
  staff_salary_id uuid,
  staff_name text,
  is_closed boolean,
  balance bigint,
  next_change date
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_salaries(get_staff_salary.brand_id);
  return query
  select
    salaries.id,
    coalesce(staff.full_name, staff.username),
    staff.status = 'closed',
    coalesce(private.staff_advance_balance(salaries.id), 0),
    (
      select min(components.starts_month) from public.salary_components as components
      where components.staff_salary_id = salaries.id
        and components.starts_month > private.this_month()
        and (components.ends_month is null or components.ends_month > components.starts_month)
    )
  from public.staff
  join public.brands on brands.company_id = staff.company_id
  left join public.staff_salaries as salaries
    on salaries.staff_id = staff.id and salaries.brand_id = brands.id
  where staff.id = get_staff_salary.staff_id and brands.id = get_staff_salary.brand_id;
end
$$;

create function public.get_salary_payment(salary_payment_id uuid) returns table (
  id uuid,
  staff_id uuid,
  staff_name text,
  month date,
  document_number text,
  base bigint,
  allowances bigint,
  fixed_deductions bigint,
  additions bigint,
  deductions bigint,
  repayment bigint,
  balance_after bigint,
  amount bigint,
  lines jsonb,
  paid_on date,
  cash_account_name text,
  created_at timestamptz,
  created_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  slip_brand_id uuid;
begin
  select slips.brand_id into slip_brand_id
  from public.salary_payments as slips where slips.id = get_salary_payment.salary_payment_id;
  perform private.require_salaries(slip_brand_id);

  return query
  select
    slips.id, salaries.staff_id, private.staff_name(salaries.staff_id), slips.month, slips.document_number,
    slips.base, slips.allowances, slips.fixed_deductions, slips.additions, slips.deductions, slips.repayment,
    slips.balance_after, slips.amount,
    (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', items.id, 'kind', items.kind, 'label', items.label, 'amount', items.amount)
        order by items.kind, items.label, items.id
      ), '[]')
      from public.salary_payment_lines as items where items.salary_payment_id = slips.id
    ),
    slips.paid_on, accounts.name,
    slips.created_at, private.staff_name(slips.created_by),
    slips.voided_at, private.staff_name(slips.voided_by), slips.void_reason
  from public.salary_payments as slips
  join public.staff_salaries as salaries on salaries.id = slips.staff_salary_id
  left join public.cash_accounts as accounts on accounts.id = slips.cash_account_id
  where slips.id = get_salary_payment.salary_payment_id;
end
$$;

create function public.list_salary_payments(
  brand_id uuid,
  staff_id uuid,
  search text default '',
  only_statuses public.transaction_status[] default '{}',
  sort public.amount_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  month date,
  document_number text,
  amount bigint,
  repayment bigint,
  paid_on date,
  voided_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_salaries(list_salary_payments.brand_id);
  return query
  with sorted as (
    select
      slips.*,
      case when sort = 'amount' then -slips.amount else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from slips.month) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from slips.created_at) as time_key
    from public.salary_payments as slips
    join public.staff_salaries as salaries on salaries.id = slips.staff_salary_id
    where slips.brand_id = list_salary_payments.brand_id and salaries.staff_id = list_salary_payments.staff_id
  )
  select
    sorted.id, sorted.month, sorted.document_number, sorted.amount, sorted.repayment, sorted.paid_on, sorted.voided_at
  from sorted
  where sorted.document_number ilike private.search_pattern(list_salary_payments.search)
    and (
      cardinality(only_statuses) = 0
      or (case when sorted.voided_at is null then 'recorded' else 'voided' end)::public.transaction_status
        = any (only_statuses)
    )
    and (
      after_id is null
      or (sorted.number_key, sorted.day_key, sorted.time_key, sorted.id) > (
        select last_seen.number_key, last_seen.day_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.day_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_salary_adjustments(
  brand_id uuid,
  search text default '',
  only_directions public.pay_direction[] default '{}',
  only_statuses public.pay_adjustment_status[] default '{}',
  occurred_from date default null,
  occurred_until date default null,
  sort public.amount_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  staff_id uuid,
  staff_name text,
  direction public.pay_direction,
  amount bigint,
  reason text,
  occurred_on date,
  status public.pay_adjustment_status,
  salary_payment_id uuid,
  slip_number text,
  recorded_by_name text,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_salaries(list_salary_adjustments.brand_id);

  return query
  with sorted as (
    select
      adjustments.*,
      salaries.staff_id,
      people.staff_name,
      (case
        when adjustments.voided_at is not null then 'voided'
        when adjustments.salary_payment_id is not null then 'used'
        else 'waiting'
      end)::public.pay_adjustment_status as status,
      case when sort = 'name' then lower(people.staff_name) else '' end as text_key,
      case when sort = 'amount' then -adjustments.amount else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from adjustments.occurred_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from adjustments.created_at) as time_key
    from public.salary_adjustments as adjustments
    join public.staff_salaries as salaries on salaries.id = adjustments.staff_salary_id
    cross join lateral (select private.staff_name(salaries.staff_id) as staff_name) as people
    where adjustments.brand_id = list_salary_adjustments.brand_id
  )
  select
    sorted.id, sorted.staff_id, sorted.staff_name, sorted.direction, sorted.amount, sorted.reason,
    sorted.occurred_on, sorted.status, sorted.salary_payment_id, slips.document_number,
    private.staff_name(sorted.created_by), sorted.void_reason
  from sorted
  left join public.salary_payments as slips on slips.id = sorted.salary_payment_id
  where concat_ws(' ', sorted.staff_name, sorted.reason) ilike private.search_pattern(list_salary_adjustments.search)
    and (cardinality(only_directions) = 0 or sorted.direction = any (only_directions))
    and (cardinality(only_statuses) = 0 or sorted.status = any (only_statuses))
    and (occurred_from is null or sorted.occurred_on >= occurred_from)
    and (occurred_until is null or sorted.occurred_on <= occurred_until)
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.day_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_staff_cash_advances(
  brand_id uuid,
  search text default '',
  only_statuses public.cash_advance_status[] default '{}',
  sort public.cash_advance_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  staff_id uuid,
  staff_name text,
  balance bigint,
  last_moved_on date
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_salaries(list_staff_cash_advances.brand_id);

  return query
  with sorted as (
    select
      salaries.staff_id, people.staff_name, ledger.balance, ledger.last_moved_on,
      case list_staff_cash_advances.sort
        when 'newest' then -(ledger.last_moved_on - date '2000-01-01')
        when 'largest' then -ledger.balance
        else 0
      end as number_key,
      lower(people.staff_name) as text_key
    from (
      select
        movements.staff_salary_id,
        sum(
          case when movements.kind in ('opening', 'advance') then movements.amount else -movements.amount end
        )::bigint as balance,
        max(movements.occurred_on) as last_moved_on
      from public.cash_advance_movements as movements
      where movements.brand_id = list_staff_cash_advances.brand_id
        and movements.staff_salary_id is not null
        and movements.voided_at is null
      group by movements.staff_salary_id
    ) as ledger
    join public.staff_salaries as salaries on salaries.id = ledger.staff_salary_id
    cross join lateral (select private.staff_name(salaries.staff_id) as staff_name) as people
  )
  select sorted.staff_id, sorted.staff_name, sorted.balance, sorted.last_moved_on
  from sorted
  where sorted.staff_name ilike private.search_pattern(list_staff_cash_advances.search)
    and (
      cardinality(only_statuses) = 0
      or (case when sorted.balance = 0 then 'settled' else 'running' end)::public.cash_advance_status
        = any (only_statuses)
    )
    and (
      after_id is null
      or (sorted.number_key, sorted.text_key, sorted.staff_id) > (
        select last_seen.number_key, last_seen.text_key, last_seen.staff_id
        from sorted as last_seen where last_seen.staff_id = after_id
      )
    )
  order by sorted.number_key, sorted.text_key, sorted.staff_id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_staff_cash_advance_movements(
  brand_id uuid,
  staff_id uuid,
  search text default '',
  only_kinds public.cash_advance_kind[] default '{}',
  occurred_from date default null,
  occurred_until date default null,
  sort public.amount_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  kind public.cash_advance_kind,
  amount bigint,
  balance bigint,
  occurred_on date,
  document_number text,
  note text,
  cash_account_name text,
  salary_payment_id uuid,
  slip_number text,
  recorded_by_name text,
  voided_at timestamptz,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_salaries(list_staff_cash_advance_movements.brand_id);

  return query
  with ledger as (
    select
      movements.*,
      coalesce(sum(
        case when movements.kind in ('opening', 'advance') then movements.amount else -movements.amount end
      ) filter (where movements.voided_at is null)
        over (order by movements.occurred_on, movements.created_at, movements.id), 0)::bigint as balance
    from public.cash_advance_movements as movements
    join public.staff_salaries as salaries on salaries.id = movements.staff_salary_id
    where movements.brand_id = list_staff_cash_advance_movements.brand_id
      and salaries.staff_id = list_staff_cash_advance_movements.staff_id
  ), sorted as (
    select
      ledger.*,
      accounts.name as cash_account_name,
      slips.document_number as slip_number,
      case when sort = 'amount' then -ledger.amount else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from ledger.occurred_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from ledger.created_at) as time_key
    from ledger
    left join public.cash_accounts as accounts on accounts.id = ledger.cash_account_id
    left join public.salary_payments as slips on slips.id = ledger.salary_payment_id
  )
  select
    sorted.id, sorted.kind, sorted.amount, sorted.balance, sorted.occurred_on, sorted.document_number,
    sorted.note, sorted.cash_account_name, sorted.salary_payment_id, sorted.slip_number,
    private.staff_name(sorted.created_by), sorted.voided_at, sorted.void_reason
  from sorted
  where concat_ws(' ', sorted.document_number, sorted.slip_number, sorted.note, sorted.cash_account_name)
      ilike private.search_pattern(list_staff_cash_advance_movements.search)
    and (cardinality(only_kinds) = 0 or sorted.kind = any (only_kinds))
    and (occurred_from is null or sorted.occurred_on >= occurred_from)
    and (occurred_until is null or sorted.occurred_on <= occurred_until)
    and (
      after_id is null
      or (sorted.number_key, sorted.day_key, sorted.time_key, sorted.id) > (
        select last_seen.number_key, last_seen.day_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.day_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  private.cash_balance(uuid),
  private.last_salary_month(uuid, date),
  private.count_late_salaries(uuid, date)
to authenticated;
grant execute on function
  public.my_brands(),
  public.save_salary_components(uuid, uuid, date, jsonb, uuid, uuid),
  public.record_salary_adjustment(uuid, uuid, public.pay_direction, bigint, text, date, uuid, uuid),
  public.void_salary_adjustment(uuid, text),
  public.record_staff_cash_advance(
    uuid, uuid, public.cash_advance_kind, bigint, date, uuid, text, uuid, uuid
  ),
  public.void_staff_cash_advance(uuid, text),
  public.pay_salaries(uuid, date, jsonb, uuid, date, bigint),
  public.void_salary_payment(uuid, text),
  public.set_pay_day(uuid, integer),
  public.get_salary_month(uuid),
  public.list_salaries(uuid, date, text, public.salary_status[], uuid[], public.salary_sort, uuid),
  public.list_salary_items(uuid, uuid, date),
  public.get_staff_salary(uuid, uuid),
  public.get_salary_payment(uuid),
  public.list_salary_payments(
    uuid, uuid, text, public.transaction_status[], public.amount_sort, uuid, integer
  ),
  public.list_salary_adjustments(
    uuid, text, public.pay_direction[], public.pay_adjustment_status[], date, date, public.amount_sort, uuid, integer
  ),
  public.list_staff_cash_advances(
    uuid, text, public.cash_advance_status[], public.cash_advance_sort, uuid, integer
  ),
  public.list_staff_cash_advance_movements(
    uuid, uuid, text, public.cash_advance_kind[], date, date, public.amount_sort, uuid, integer
  )
to authenticated;

select private.add_cash_source('salary_payment', 'Gaji karyawan', 'money_out', true);
select private.add_cash_source('staff_cash_advance', 'Kasbon karyawan', 'money_out');
