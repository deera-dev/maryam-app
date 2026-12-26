create table public.cutting_rates (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  spreads integer not null check (spreads between 1 and 50),
  amount bigint not null check (amount between 1 and 10000000),
  effective_from date not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  constraint cutting_rates_day_key unique (brand_id, spreads, effective_from)
);
create index cutting_rates_created_by_idx on public.cutting_rates (created_by);

create table public.cutting_wages (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null unique,
  spreads integer not null check (spreads between 1 and 50),
  rate bigint check (rate between 1 and 10000000),
  has_own_rate boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  check (rate is not null or not has_own_rate)
);
create index cutting_wages_brand_id_idx on public.cutting_wages (brand_id);
create index cutting_wages_model_idx on public.cutting_wages (product_model_id, brand_id);
create index cutting_wages_created_by_idx on public.cutting_wages (created_by);

create table public.cutting_wage_payments (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null,
  wage_payment_id uuid not null,
  spreads integer not null,
  rate bigint not null,
  pieces integer not null,
  amount bigint not null check (amount <> 0),
  is_correction boolean not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (product_model_id, wage_payment_id),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  foreign key (wage_payment_id, brand_id) references public.wage_payments (id, brand_id)
);
create index cutting_wage_payments_brand_id_idx on public.cutting_wage_payments (brand_id);
create index cutting_wage_payments_model_idx on public.cutting_wage_payments (product_model_id, brand_id);
create index cutting_wage_payments_slip_idx on public.cutting_wage_payments (wage_payment_id, brand_id);
create index cutting_wage_payments_created_by_idx on public.cutting_wage_payments (created_by);

alter table public.cutting_rates enable row level security;
alter table public.cutting_wages enable row level security;
alter table public.cutting_wage_payments enable row level security;
grant select on public.cutting_rates, public.cutting_wages, public.cutting_wage_payments to authenticated;
create policy "cutting staff and payers read cutting rates of their brands" on public.cutting_rates for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{cutting,sewing,finance}')));
create policy "cutting staff and payers read cutting wages of their brands" on public.cutting_wages for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{cutting,sewing,finance}')));
create policy "payers read paid cutting wages of their brands" on public.cutting_wage_payments for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));

create trigger write_audit_log after insert or update or delete on public.cutting_rates
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.cutting_wages
for each row execute function private.write_audit_log('product_model_id');
create trigger write_audit_log after insert or update or delete on public.cutting_wage_payments
for each row execute function private.write_audit_log('product_model_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('cutting_wage_payments', 'wage_payment_id', 'view_salary'),
  ('cutting_wage_payments', 'amount', 'view_salary'),
  ('wage_payments', 'cutting_wage', 'view_salary');
insert into private.history_parents (child_table, parent_table, roles) values
  ('cutting_wages', 'product_models', '{cutting,sewing,finance}'),
  ('cutting_wage_payments', 'product_models', '{sewing,finance}');
insert into private.history_tables (table_name, place, parts) values
  ('cutting_rates', 'main', '{cutting,sewing}'),
  ('cutting_wages', 'main', '{cutting}'),
  ('cutting_wage_payments', 'detail', '{sewing}');
insert into private.draft_forms (form_name, roles) values
  ('cutting_rates', '{}'),
  ('cutting_spreads', '{cutting,fabric_warehouse}');

alter table public.workers
  add column does_cutting boolean not null default false,
  drop constraint workers_work_check,
  add constraint workers_work_check check (does_cutting or does_sewing or does_finishing or makes_samples);
alter table public.cutters add column worker_id uuid;

create function private.add_cutter_worker() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.worker_id is null then
    new.worker_id := gen_random_uuid();
    insert into public.workers (id, brand_id, code, name, does_sewing, does_cutting, archived_at)
    select new.worker_id, new.brand_id, candidate.code, new.name, false, true, new.archived_at
    from (
      select new.initials || case when place = 0 then '' else ' CUT' || case when place = 1 then '' else ' ' || place end end as code, place
      from generate_series(0, 50) as place
    ) as candidate
    where not exists (
      select from public.workers as others where others.brand_id = new.brand_id and others.code = candidate.code
    )
    order by candidate.place
    limit 1;
  end if;
  return new;
end
$$;
create trigger add_cutter_worker before insert or update of worker_id on public.cutters
for each row execute function private.add_cutter_worker();

update public.cutters set worker_id = null;
alter table public.cutters
  alter column worker_id set not null,
  add foreign key (worker_id, brand_id) references public.workers (id, brand_id);
create index cutters_worker_id_idx on public.cutters (worker_id, brand_id);

create function private.cutting_rate_on(brand_id uuid, spreads integer, day date) returns bigint
language sql stable set search_path = ''
as $$
  select rates.amount
  from public.cutting_rates as rates
  where rates.brand_id = cutting_rate_on.brand_id and rates.spreads = cutting_rate_on.spreads
  order by
    rates.effective_from > cutting_rate_on.day,
    case when rates.effective_from <= cutting_rate_on.day then cutting_rate_on.day - rates.effective_from end,
    rates.effective_from
  limit 1
$$;

create function private.cutting_pay_starts_on(brand_id uuid) returns date
language sql stable set search_path = ''
as $$
  select min(rates.effective_from) from public.cutting_rates as rates
  where rates.brand_id = cutting_pay_starts_on.brand_id
$$;

create function private.refresh_cutting_wages(brand_id uuid) returns void
language sql set search_path = ''
as $$
  update public.cutting_wages as wages set rate = fresh.rate
  from (
    select
      kept.id,
      private.cutting_rate_on(kept.brand_id, kept.spreads, models.cut_on) as rate
    from public.cutting_wages as kept
    join public.product_models as models on models.id = kept.product_model_id
    where kept.brand_id = refresh_cutting_wages.brand_id
      and not kept.has_own_rate
      and not exists (
        select from public.cutting_wage_payments as paid where paid.product_model_id = kept.product_model_id
      )
  ) as fresh
  where wages.id = fresh.id and wages.rate is distinct from fresh.rate
$$;

create function private.set_cutting_wage(model public.product_models, spreads integer, own_rate bigint) returns void
language plpgsql set search_path = ''
as $$
declare
  is_own boolean := set_cutting_wage.own_rate is not null;
begin
  if set_cutting_wage.spreads is null or not is_own
    and model.brand_id not in (select private.managed_brand_ids())
    and exists (
      select from public.cutting_wages as wages
      where wages.product_model_id = model.id and wages.spreads = set_cutting_wage.spreads and wages.has_own_rate
    ) then
    return;
  end if;
  if is_own then
    perform private.require_brand(model.brand_id, '{}');
    if private.cutting_pay_starts_on(model.brand_id) is null then
      raise exception 'Set the cutting rates first' using errcode = 'CW001';
    end if;
  end if;
  insert into public.cutting_wages as kept (brand_id, product_model_id, spreads, rate, has_own_rate)
  values (
    model.brand_id, model.id, set_cutting_wage.spreads,
    coalesce(set_cutting_wage.own_rate, private.cutting_rate_on(model.brand_id, set_cutting_wage.spreads, model.cut_on)),
    is_own
  )
  on conflict (product_model_id) do update
  set spreads = excluded.spreads, rate = excluded.rate, has_own_rate = excluded.has_own_rate
  where (kept.spreads, kept.has_own_rate) is distinct from (excluded.spreads, excluded.has_own_rate)
    or is_own and kept.rate <> excluded.rate
    or kept.rate is null and excluded.rate is not null;
end
$$;

create view private.cutting_wage_totals as
  select
    models.id as product_model_id,
    models.brand_id,
    models.cutter_id,
    models.code,
    models.cut_on,
    cut.pieces,
    wages.id as cutting_wage_id,
    wages.spreads,
    wages.rate,
    wages.has_own_rate,
    wages.created_at,
    cut.pieces * wages.rate as amount,
    coalesce(models.cut_on >= private.cutting_pay_starts_on(models.brand_id), false) as is_paid_here,
    paid.amount as paid_amount,
    paid.pieces as paid_pieces
  from public.product_models as models
  left join public.cutting_wages as wages on wages.product_model_id = models.id
  cross join lateral (
    select (case when models.voided_at is null then coalesce(sum(results.quantity), 0) else 0 end)::integer as pieces
    from public.cutting_results as results
    where results.product_model_id = models.id
  ) as cut
  cross join lateral (
    select sum(payments.amount)::bigint as amount, sum(payments.pieces)::integer as pieces
    from public.cutting_wage_payments as payments
    where payments.product_model_id = models.id
  ) as paid;

create view private.cutting_wage_dues as
  select
    totals.*,
    cutters.worker_id,
    totals.amount - coalesce(totals.paid_amount, 0) as due_amount,
    totals.pieces - coalesce(totals.paid_pieces, 0) as due_pieces,
    totals.paid_amount is not null as is_correction
  from private.cutting_wage_totals as totals
  join public.cutters on cutters.id = totals.cutter_id
  where totals.is_paid_here and totals.amount <> coalesce(totals.paid_amount, 0);

alter table public.wage_payments
  add column cutting_wage bigint not null default 0 check (cutting_wage >= 0);
alter table public.wage_payments
  alter column transfer_amount set expression as (
    sewing_wage + finishing_wage + cutting_wage + additions - deductions - repayment + new_advances
  );

create function private.patch_function(target text, changes text[][], is_replaced boolean default false) returns void
language plpgsql set search_path = ''
as $$
declare
  found_function regprocedure := patch_function.target::regprocedure;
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

do $$
begin
  execute 'create or replace view private.pay_items with (security_invoker = true) as '
    || rtrim(pg_get_viewdef('private.pay_items'::regclass), ';')
    || $items$
      union all
      select
        paid.brand_id, slips.worker_id,
        (case when paid.amount < 0 then 'cutting_deduction' else 'cutting' end)::public.pay_item_kind,
        paid.id, models.cut_on, abs(paid.amount), paid.created_at, paid.wage_payment_id, models.code,
        case when not paid.is_correction then paid.spreads::text end,
        case when not paid.is_correction then paid.pieces end,
        case when not paid.is_correction then paid.rate end,
        null::date
      from public.cutting_wage_payments as paid
      join public.wage_payments as slips on slips.id = paid.wage_payment_id
      join public.product_models as models on models.id = paid.product_model_id
      union all
      select
        dues.brand_id, dues.worker_id,
        (case when dues.due_amount < 0 then 'cutting_deduction' else 'cutting' end)::public.pay_item_kind,
        dues.cutting_wage_id, dues.cut_on, abs(dues.due_amount), dues.created_at, null::uuid, dues.code,
        case when not dues.is_correction then dues.spreads::text end,
        case when not dues.is_correction then dues.pieces end,
        case when not dues.is_correction then dues.rate end,
        null::date
      from private.cutting_wage_dues as dues
    $items$;
end
$$;

select private.patch_function('private.due_items(uuid, date)', array[
  ['''card'', ''finishing'', ''addition''', '''card'', ''finishing'', ''cutting'', ''addition'''],
  ['(''deduction'', ''defect'')', '(''deduction'', ''defect'', ''cutting_deduction'')']
]);
select private.patch_function('private.open_pay_lines(uuid, date)', array[
  ['finishing_wage bigint', 'finishing_wage bigint, cutting_pieces integer, cutting_wage bigint'],
  [
    'as finishing_wage,',
    'as finishing_wage,
      coalesce(sum(items.quantity) filter (where items.kind = ''cutting''), 0)::integer as cutting_pieces,
      coalesce(sum(items.amount) filter (where items.kind = ''cutting''), 0)::bigint as cutting_wage,'
  ],
  ['lines.finishing_pieces, lines.finishing_wage,', 'lines.finishing_pieces, lines.finishing_wage, lines.cutting_pieces, lines.cutting_wage,'],
  ['lines.sewing_wage + lines.finishing_wage', 'lines.sewing_wage + lines.finishing_wage + lines.cutting_wage'],
  ['(''deduction'', ''defect'')', '(''deduction'', ''defect'', ''cutting_deduction'')']
], true);
select private.patch_function('public.plan_repayment(uuid, uuid, date, bigint, boolean)', array[
  ['lines.sewing_wage + lines.finishing_wage', 'lines.sewing_wage + lines.finishing_wage + lines.cutting_wage']
]);
select private.patch_function('private.close_pay_line(uuid, uuid, date)', array[
  ['sewing_wage, finishing_wage, additions', 'sewing_wage, finishing_wage, cutting_wage, additions'],
  ['line.sewing_wage, line.finishing_wage,', 'line.sewing_wage, line.finishing_wage, line.cutting_wage,'],
  ['line.sewing_wage + line.finishing_wage', 'line.sewing_wage + line.finishing_wage + line.cutting_wage'],
  ['(''deduction'', ''defect'')', '(''deduction'', ''defect'', ''cutting_deduction'')'],
  [
    '  update public.pay_adjustments as adjustments set wage_payment_id = slip_id',
    '  insert into public.cutting_wage_payments (
    brand_id, product_model_id, wage_payment_id, spreads, rate, pieces, amount, is_correction
  )
  select
    dues.brand_id, dues.product_model_id, slip_id, dues.spreads, dues.rate, dues.due_pieces, dues.due_amount,
    dues.is_correction
  from private.cutting_wage_dues as dues
  where dues.cutting_wage_id = any (line.item_ids);
  update public.pay_adjustments as adjustments set wage_payment_id = slip_id'
  ]
]);
select private.patch_function('public.void_wage_payment(uuid, text)', array[
  ['slip.sewing_wage + slip.finishing_wage', 'slip.sewing_wage + slip.finishing_wage + slip.cutting_wage'],
  [
    '  update public.pay_adjustments as adjustments set wage_payment_id = null',
    '  delete from public.cutting_wage_payments as paid where paid.wage_payment_id = slip.id;
  update public.pay_adjustments as adjustments set wage_payment_id = null'
  ],
  [
    'perform private.refresh_finishing_wages(slip.brand_id);',
    'perform private.refresh_finishing_wages(slip.brand_id);
  perform private.refresh_cutting_wages(slip.brand_id);'
  ]
]);
select private.patch_function(
  'public.list_payroll(uuid, date, text, public.pay_line_status[], uuid, public.payroll_sort)', array[
    ['finishing_wage bigint', 'finishing_wage bigint, cutting_pieces integer, cutting_wage bigint'],
    ['paid.finishing_pieces, slips.finishing_wage,', 'paid.finishing_pieces, slips.finishing_wage, paid.cutting_pieces, slips.cutting_wage,'],
    [
      'as finishing_pieces',
      'as finishing_pieces,
        coalesce(sum(items.quantity) filter (where items.kind = ''cutting''), 0)::integer as cutting_pieces'
    ],
    [
      'open_lines.finishing_pieces, open_lines.finishing_wage,',
      'open_lines.finishing_pieces, open_lines.finishing_wage, open_lines.cutting_pieces, open_lines.cutting_wage,'
    ],
    ['open_lines.sewing_wage + open_lines.finishing_wage', 'open_lines.sewing_wage + open_lines.finishing_wage + open_lines.cutting_wage'],
    [' lines.finishing_pieces, lines.finishing_wage,', ' lines.finishing_pieces, lines.finishing_wage, lines.cutting_pieces, lines.cutting_wage,'],
    ['-lines.pieces - lines.finishing_pieces', '-lines.pieces - lines.finishing_pieces - lines.cutting_pieces']
  ], true
);
select private.patch_function('public.get_wage_payment(uuid)', array[
  ['finishing_wage bigint', 'finishing_wage bigint, cutting_wage bigint'],
  ['slips.finishing_wage,', 'slips.finishing_wage, slips.cutting_wage,']
], true);
select private.patch_function('public.list_payroll_extras(uuid, date)', array[
  ['not in (''card'', ''finishing'')', 'not in (''card'', ''finishing'', ''cutting'')']
]);
select private.patch_function('public.list_worker_books(uuid, date, date, uuid)', array[
  ['slips.sewing_wage + slips.finishing_wage', 'slips.sewing_wage + slips.finishing_wage + slips.cutting_wage']
]);
select private.patch_function('private.count_late_wages(uuid)', array[
  [
    '  ) as late',
    '    union all
    select dues.worker_id
    from private.cutting_wage_dues as dues
    where dues.brand_id = count_late_wages.brand_id
      and dues.cut_on <= (now() at time zone ''Asia/Jakarta'')::date
        - (extract(isodow from (now() at time zone ''Asia/Jakarta'')::date)::integer % 7) - 1
  ) as late'
  ]
]);
select private.patch_function(
  'private.wages_report(uuid, public.report_grouping, text, date, date, uuid[], uuid)', array[
    ['payments.sewing_wage + payments.finishing_wage', 'payments.sewing_wage + payments.finishing_wage + payments.cutting_wage'],
    ['''finishing'', sum(slips.finishing_wage),', '''finishing'', sum(slips.finishing_wage), ''cutting'', sum(slips.cutting_wage),']
  ]
);

select private.patch_function(
  'public.save_worker(uuid, uuid, text, text, text, text, boolean, boolean, boolean, public.payment_account_kind, text, text, text, uuid, uuid)',
  array[
    ['editing_key uuid DEFAULT NULL::uuid)', 'editing_key uuid DEFAULT NULL::uuid, does_cutting boolean DEFAULT NULL::boolean)'],
    ['does_finishing, makes_samples
  ) values', 'does_finishing, makes_samples, does_cutting
  ) values'],
    ['save_worker.makes_samples
  )', 'save_worker.makes_samples,
    coalesce(save_worker.does_cutting, false)
  )'],
    ['makes_samples = excluded.makes_samples', 'makes_samples = excluded.makes_samples,
    does_cutting = coalesce(save_worker.does_cutting, saved.does_cutting)']
  ], true
);
select private.patch_function(
  'public.list_workers(uuid, text, public.work_kind[], public.master_status[], public.worker_sort, uuid, integer)', array[
    ['makes_samples boolean,', 'makes_samples boolean, does_cutting boolean,'],
    ['sorted.makes_samples, sorted.archived_at', 'sorted.makes_samples, sorted.does_cutting, sorted.archived_at'],
    ['or sorted.does_sewing and', 'or sorted.does_cutting and ''cutting'' = any (only_kinds)
      or sorted.does_sewing and']
  ], true
);

do $$
declare
  definition text := rtrim(pg_get_viewdef('private.product_model_costs'::regclass), ';');
  whole_cost text := 'COALESCE(finishing.cost, (0)::bigint)) AS total)';
  last_column text := E'missing.unpriced\n   FROM';
begin
  if strpos(definition, whole_cost) = 0 or strpos(definition, last_column) = 0 then
    raise exception 'The view of the costs changed';
  end if;
  definition := replace(
    definition, whole_cost,
    'COALESCE(finishing.cost, (0)::bigint)) + cutting.cost as total, cutting.cost as cutting_cost
      from (
        select coalesce((
          select cut.pieces * wages.rate from public.cutting_wages as wages where wages.product_model_id = models.id
        ), 0)::bigint as cost
      ) as cutting)'
  );
  definition := replace(definition, last_column, E'missing.unpriced,\n    spent.cutting_cost\n   FROM');
  execute 'create or replace view private.product_model_costs as ' || definition;
end
$$;

drop view private.full_model_costs;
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
      case when costs.cutting_cost = 0 then 'cutting' end,
      case when costs.sewing_cost = 0 then 'sewing' end,
      case when costs.finishing_cost = 0 then 'finishing' end,
      case when sheet.id is null then 'fixed_cost' end
    ]::public.cost_gap[], null) as gaps
  ) as missing;

select private.patch_function('public.get_product_costs(uuid)', array[
  ['sewing_cost bigint,', 'cutting_cost bigint, cutting_spreads integer, cutting_rate bigint, sewing_cost bigint,'],
  [
    'costs.supply_cost, costs.sewing_cost,',
    'costs.supply_cost, costs.cutting_cost, (
      select wages.spreads from public.cutting_wages as wages where wages.product_model_id = models.id
    ), (
      select wages.rate from public.cutting_wages as wages where wages.product_model_id = models.id
    ), costs.sewing_cost,'
  ]
], true);
select private.patch_function(
  'public.list_product_costs(uuid, text, public.cost_status[], boolean, boolean, date, date, public.cost_sort, uuid, integer)',
  array[
    ['sewing_cost bigint,', 'cutting_cost bigint, sewing_cost bigint,'],
    ['sorted.sewing_cost,', 'sorted.cutting_cost, sorted.sewing_cost,']
  ], true
);

select private.patch_function(
  'public.record_cutting(uuid, uuid, uuid, date, uuid, text, jsonb, jsonb, text, uuid, uuid, uuid)', array[
    ['work_order_id uuid DEFAULT NULL::uuid)', 'work_order_id uuid DEFAULT NULL::uuid, spreads integer DEFAULT NULL::integer, own_rate bigint DEFAULT NULL::bigint)'],
    [
      '  perform private.require_cut_colors(record_cutting.product_model_id);',
      '  perform private.require_cut_colors(record_cutting.product_model_id);
  perform private.set_cutting_wage(saved, record_cutting.spreads, record_cutting.own_rate)
  from public.product_models as saved where saved.id = record_cutting.product_model_id;'
    ]
  ], true
);
select private.patch_function(
  'public.correct_cutting(uuid, date, jsonb, jsonb, text, text, uuid, uuid)', array[
    ['editing_key uuid DEFAULT NULL::uuid)', 'editing_key uuid DEFAULT NULL::uuid, spreads integer DEFAULT NULL::integer, own_rate bigint DEFAULT NULL::bigint)'],
    [
      '  perform private.finish_draft(correct_cutting.draft_id, correct_cutting.editing_key);',
      '  perform private.set_cutting_wage(saved, correct_cutting.spreads, correct_cutting.own_rate)
  from public.product_models as saved where saved.id = model.id;
  if model.cut_on <> correct_cutting.cut_on then
    perform private.refresh_cutting_wages(model.brand_id);
  end if;
  perform private.finish_draft(correct_cutting.draft_id, correct_cutting.editing_key);'
    ]
  ], true
);
select private.patch_function('public.get_cutting(uuid)', array[
  [
    '''cut_on'', model.cut_on,',
    '''cut_on'', model.cut_on,
    ''spreads'', (select wages.spreads from public.cutting_wages as wages where wages.product_model_id = model.id),
    ''own_rate'', (
      select wages.rate from public.cutting_wages as wages
      where wages.product_model_id = model.id and wages.has_own_rate
        and model.brand_id in (select private.managed_brand_ids())
    ),'
  ]
]);
drop function private.patch_function(text, text[][], boolean);

create function public.save_cutting_rates(
  brand_id uuid,
  effective_from date,
  rates jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
  earliest date;
begin
  perform private.require_brand(save_cutting_rates.brand_id, '{}');
  earliest := case when private.cutting_pay_starts_on(save_cutting_rates.brand_id) is null then today - 6 else today end;
  if save_cutting_rates.effective_from is null or save_cutting_rates.effective_from < earliest then
    raise exception 'A wage cannot change in the past' using errcode = 'WG001';
  end if;
  if jsonb_array_length(save_cutting_rates.rates) = 0 then
    raise exception 'There are no rates here' using errcode = 'CW001';
  end if;

  insert into public.cutting_rates as saved (brand_id, spreads, amount, effective_from)
  select save_cutting_rates.brand_id, typed.spreads, typed.amount, save_cutting_rates.effective_from
  from jsonb_to_recordset(save_cutting_rates.rates) as typed (spreads integer, amount bigint)
  on conflict on constraint cutting_rates_day_key do update set amount = excluded.amount
  where saved.amount <> excluded.amount;

  perform private.refresh_cutting_wages(save_cutting_rates.brand_id);
  perform private.finish_draft(save_cutting_rates.draft_id, save_cutting_rates.editing_key);
end
$$;

create function public.cancel_cutting_rates(brand_id uuid, effective_from date) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_brand(cancel_cutting_rates.brand_id, '{}');
  if cancel_cutting_rates.effective_from <= (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'This wage is already in use' using errcode = 'WG002';
  end if;
  delete from public.cutting_rates as rates
  where rates.brand_id = cancel_cutting_rates.brand_id and rates.effective_from = cancel_cutting_rates.effective_from;
  perform private.refresh_cutting_wages(cancel_cutting_rates.brand_id);
end
$$;

create function public.list_cutting_rates(brand_id uuid) returns table (
  effective_from date,
  rates jsonb,
  status public.wage_rate_status
)
language sql stable security invoker set search_path = ''
as $$
  with days as (
    select
      rates.effective_from,
      jsonb_agg(jsonb_build_object('spreads', rates.spreads, 'amount', rates.amount) order by rates.spreads) as rates,
      rates.effective_from > (now() at time zone 'Asia/Jakarta')::date as is_upcoming
    from public.cutting_rates as rates
    where rates.brand_id = list_cutting_rates.brand_id
    group by rates.effective_from
  )
  select
    days.effective_from,
    days.rates,
    (case
      when days.is_upcoming then 'upcoming'
      when row_number() over (partition by days.is_upcoming order by days.effective_from desc) = 1 then 'current'
      else 'past'
    end)::public.wage_rate_status
  from days
  order by days.effective_from desc
$$;

create function public.find_cutting_rates(brand_id uuid, day date) returns table (spreads integer, amount bigint)
language sql stable security invoker set search_path = ''
as $$
  select distinct on (rates.spreads) rates.spreads, rates.amount
  from public.cutting_rates as rates
  where rates.brand_id = find_cutting_rates.brand_id
  order by
    rates.spreads,
    rates.effective_from > find_cutting_rates.day,
    case when rates.effective_from <= find_cutting_rates.day then find_cutting_rates.day - rates.effective_from end,
    rates.effective_from
$$;

create function public.set_cutting_spreads(
  brand_id uuid,
  cuts jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  cut record;
begin
  perform private.require_brand(set_cutting_spreads.brand_id, '{cutting,fabric_warehouse}');
  if jsonb_array_length(set_cutting_spreads.cuts) not between 1 and 300 then
    raise exception 'There are no cuts here' using errcode = 'CW002';
  end if;

  for cut in
    select typed.product_model_id, typed.spreads, models as model, kept.spreads as known
    from jsonb_to_recordset(set_cutting_spreads.cuts) as typed (product_model_id uuid, spreads integer)
    left join public.product_models as models
      on models.id = typed.product_model_id and models.brand_id = set_cutting_spreads.brand_id
        and models.voided_at is null
    left join public.cutting_wages as kept on kept.product_model_id = models.id
    order by typed.product_model_id
  loop
    if cut.model is null then
      raise exception 'This cut belongs to another brand' using errcode = '42501';
    end if;
    if cut.known is not null and cut.known <> cut.spreads then
      raise exception 'The spreads of this cut are already known' using errcode = 'CW003';
    end if;
    perform private.set_cutting_wage(cut.model, cut.spreads, null);
  end loop;
  perform private.finish_draft(set_cutting_spreads.draft_id, set_cutting_spreads.editing_key);
end
$$;

create function public.list_cuts_without_spreads(brand_id uuid) returns table (
  id uuid,
  code text,
  cutter_name text,
  cut_on date,
  pieces integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_cuts_without_spreads.brand_id, '{cutting,fabric_warehouse}');

  return query
  select totals.product_model_id, totals.code, cutters.name, totals.cut_on, totals.pieces
  from private.cutting_wage_totals as totals
  join public.cutters on cutters.id = totals.cutter_id
  where totals.brand_id = list_cuts_without_spreads.brand_id
    and totals.pieces > 0 and totals.cutting_wage_id is null
  order by totals.cut_on desc, totals.code
  limit 300;
end
$$;

create function public.count_unpriced_cuts(brand_id uuid, pays_on date) returns table (
  without_spreads integer,
  without_rate integer
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(count_unpriced_cuts.brand_id, '{sewing,finance}');

  return query
  select
    count(*) filter (where totals.cutting_wage_id is null)::integer,
    count(*) filter (where totals.cutting_wage_id is not null)::integer
  from private.cutting_wage_totals as totals
  where totals.brand_id = count_unpriced_cuts.brand_id
    and totals.is_paid_here and totals.pieces > 0 and totals.rate is null
    and totals.cut_on <= count_unpriced_cuts.pays_on;
end
$$;

create function public.list_payroll_cuts(brand_id uuid, pays_on date) returns table (
  id uuid,
  wage_payment_id uuid,
  code text,
  cut_on date,
  spreads integer,
  rate bigint,
  pieces integer,
  amount bigint,
  is_correction boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_payroll_cuts.brand_id, '{sewing,finance}');

  return query
  select
    paid.id, paid.wage_payment_id, models.code, models.cut_on, paid.spreads, paid.rate, paid.pieces, paid.amount,
    paid.is_correction
  from public.cutting_wage_payments as paid
  join public.wage_payments as slips on slips.id = paid.wage_payment_id
  join public.product_models as models on models.id = paid.product_model_id
  where slips.brand_id = list_payroll_cuts.brand_id and slips.pays_on = list_payroll_cuts.pays_on and paid.amount > 0
  order by models.cut_on, models.code;
end
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  public.list_payroll, public.get_wage_payment, public.save_worker, public.list_workers, public.get_product_costs,
  public.list_product_costs, public.record_cutting, public.correct_cutting, public.save_cutting_rates,
  public.cancel_cutting_rates, public.list_cutting_rates, public.find_cutting_rates, public.set_cutting_spreads,
  public.list_cuts_without_spreads, public.count_unpriced_cuts, public.list_payroll_cuts
from public, anon;
grant execute on function
  public.list_payroll, public.get_wage_payment, public.save_worker, public.list_workers, public.get_product_costs,
  public.list_product_costs, public.record_cutting, public.correct_cutting, public.save_cutting_rates,
  public.cancel_cutting_rates, public.list_cutting_rates, public.find_cutting_rates, public.set_cutting_spreads,
  public.list_cuts_without_spreads, public.count_unpriced_cuts, public.list_payroll_cuts
to authenticated;
