alter table public.wage_payments
  add column finishing_wage bigint not null default 0 check (finishing_wage >= 0);
alter table public.wage_payments
  alter column transfer_amount set expression as (
    sewing_wage + finishing_wage + additions - deductions - repayment + new_advances
  );
insert into private.secret_columns (table_name, column_name, permission) values
  ('wage_payments', 'finishing_wage', 'view_salary');

create or replace view private.pay_items with (security_invoker = true) as
  select
    cards.brand_id,
    cards.worker_id,
    'card'::public.pay_item_kind as kind,
    cards.id,
    least(cards.handed_in_on, kept.pays_on) as day,
    cards.quantity * cards.wage_rate as amount,
    cards.handed_in_at as recorded_at,
    kept.wage_payment_id,
    cards.number as title,
    concat_ws(' ', cards.model_code, cards.size_name) as detail,
    cards.quantity::integer as quantity,
    cards.wage_rate as unit_wage,
    kept.pays_on
  from private.sewing_card_details as cards
  join public.sewing_cards as kept on kept.id = cards.id
  where cards.worker_id is not null and cards.handed_in_on is not null and cards.voided_at is null
  union all
  select
    adjustments.brand_id,
    adjustments.worker_id,
    (case adjustments.direction when 'addition' then 'addition' else 'deduction' end)::public.pay_item_kind,
    adjustments.id,
    adjustments.occurred_on,
    adjustments.amount,
    adjustments.created_at,
    adjustments.wage_payment_id,
    adjustments.reason,
    null,
    null,
    null,
    null
  from public.pay_adjustments as adjustments
  where adjustments.voided_at is null
  union all
  select
    proposals.brand_id,
    proposals.worker_id,
    'defect',
    proposals.id,
    (proposals.decided_at at time zone 'Asia/Jakarta')::date,
    proposals.amount,
    proposals.decided_at,
    proposals.wage_payment_id,
    cards.number,
    concat_ws(' ', cards.model_code, cards.size_name),
    proposals.quantity,
    null,
    null
  from public.deduction_proposals as proposals
  join private.deduction_sources as sources on sources.deduction_proposal_id = proposals.id
  join private.sewing_card_details as cards on cards.id = sources.sewing_card_id
  where proposals.decision = 'deduct' and proposals.voided_at is null
  union all
  select
    movements.brand_id,
    movements.worker_id,
    'advance',
    movements.id,
    movements.occurred_on,
    movements.amount,
    movements.created_at,
    movements.wage_payment_id,
    movements.document_number,
    movements.note,
    null,
    null,
    null
  from public.cash_advance_movements as movements
  where movements.kind = 'advance' and movements.voided_at is null and movements.cash_account_id is null
  union all
  select
    logs.brand_id,
    logs.worker_id,
    'finishing',
    logs.id,
    logs.worked_on,
    logs.quantity * logs.rate,
    logs.created_at,
    logs.wage_payment_id,
    tasks.name,
    models.code,
    logs.quantity,
    logs.rate,
    null
  from public.finishing_work_logs as logs
  join public.finishing_tasks as tasks on tasks.id = logs.finishing_task_id
  join public.product_models as models on models.id = logs.product_model_id
  where logs.voided_at is null;

create or replace function private.due_items(brand_id uuid, pays_on date) returns table (
  worker_id uuid,
  kind public.pay_item_kind,
  id uuid,
  day date,
  amount bigint,
  title text,
  detail text,
  quantity integer,
  unit_wage bigint,
  recorded_at timestamptz,
  fits boolean
)
language sql stable set search_path = ''
as $$
  select
    due.worker_id, due.kind, due.id, due.day, due.amount, due.title, due.detail, due.quantity, due.unit_wage,
    due.recorded_at,
    due.kind not in ('deduction', 'defect') or due.deducted <= due.earned
  from (
    select
      items.*,
      coalesce(sum(items.amount) filter (where items.kind in ('card', 'finishing', 'addition'))
        over (partition by items.worker_id), 0) as earned,
      sum(items.amount) filter (where items.kind in ('deduction', 'defect'))
        over (partition by items.worker_id order by items.recorded_at, items.amount, items.id) as deducted
    from private.pay_items as items
    where items.brand_id = due_items.brand_id
      and items.wage_payment_id is null
      and coalesce(items.pays_on = due_items.pays_on, items.day <= due_items.pays_on)
  ) as due
$$;

drop function private.open_pay_lines(uuid, date);

create function private.open_pay_lines(brand_id uuid, pays_on date) returns table (
  worker_id uuid,
  card_count integer,
  pieces integer,
  sewing_wage bigint,
  finishing_pieces integer,
  finishing_wage bigint,
  additions bigint,
  deductions bigint,
  waiting_deductions bigint,
  new_advances bigint,
  balance bigint,
  repayment bigint,
  item_ids uuid[]
)
language sql stable set search_path = ''
as $$
  with lines as (
    select
      items.worker_id,
      count(*) filter (where items.kind = 'card')::integer as card_count,
      coalesce(sum(items.quantity) filter (where items.kind = 'card'), 0)::integer as pieces,
      coalesce(sum(items.amount) filter (where items.kind = 'card'), 0)::bigint as sewing_wage,
      coalesce(sum(items.quantity) filter (where items.kind = 'finishing'), 0)::integer as finishing_pieces,
      coalesce(sum(items.amount) filter (where items.kind = 'finishing'), 0)::bigint as finishing_wage,
      coalesce(sum(items.amount) filter (where items.kind = 'addition'), 0)::bigint as additions,
      coalesce(sum(items.amount) filter (where items.kind in ('deduction', 'defect') and items.fits), 0)::bigint
        as deductions,
      coalesce(sum(items.amount) filter (where not items.fits), 0)::bigint as waiting_deductions,
      coalesce(sum(items.amount) filter (where items.kind = 'advance'), 0)::bigint as new_advances,
      private.advance_balance(items.worker_id) as balance,
      array_agg(items.id) filter (where items.fits) as item_ids
    from private.due_items(open_pay_lines.brand_id, open_pay_lines.pays_on) as items
    group by items.worker_id
  )
  select
    lines.worker_id, lines.card_count, lines.pieces, lines.sewing_wage, lines.finishing_pieces, lines.finishing_wage,
    lines.additions, lines.deductions, lines.waiting_deductions, lines.new_advances, lines.balance,
    least(
      coalesce(
        planned.amount,
        (
          select case when last_slip.pays_on = open_pay_lines.pays_on then 0 else last_slip.repayment end
          from public.wage_payments as last_slip
          where last_slip.worker_id = lines.worker_id and last_slip.voided_at is null
          order by last_slip.pays_on desc, last_slip.created_at desc
          limit 1
        ),
        0
      ),
      greatest(lines.balance, 0),
      case when planned.exceeds_wage then null else lines.sewing_wage + lines.finishing_wage + lines.additions - lines.deductions end
    ),
    lines.item_ids
  from lines
  left join public.planned_repayments as planned
    on planned.worker_id = lines.worker_id and planned.pays_on = open_pay_lines.pays_on
  where lines.sewing_wage + lines.finishing_wage + lines.additions + lines.new_advances > 0
$$;

create or replace function public.plan_repayment(
  brand_id uuid,
  worker_id uuid,
  pays_on date,
  amount bigint,
  is_confirmed boolean default false
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  net_wage bigint;
  is_above_wage boolean;
begin
  perform private.require_brand(plan_repayment.brand_id, '{sewing}');
  perform private.require_payday(plan_repayment.pays_on);
  perform private.lock_worker(plan_repayment.brand_id, plan_repayment.worker_id);
  if plan_repayment.amount > private.advance_balance(plan_repayment.worker_id) then
    raise exception 'This is more than what is still owed' using errcode = 'WP003';
  end if;
  select lines.sewing_wage + lines.finishing_wage + lines.additions - lines.deductions into net_wage
  from private.open_pay_lines(plan_repayment.brand_id, plan_repayment.pays_on) as lines
  where lines.worker_id = plan_repayment.worker_id;
  if not found then
    raise exception 'There is nothing to pay' using errcode = 'WP010';
  end if;
  is_above_wage := plan_repayment.amount > net_wage;
  if is_above_wage and not plan_repayment.is_confirmed then
    raise exception 'This is more than the wage' using errcode = 'WP008';
  end if;

  insert into public.planned_repayments as planned (brand_id, worker_id, pays_on, amount, exceeds_wage)
  values (
    plan_repayment.brand_id, plan_repayment.worker_id, plan_repayment.pays_on, plan_repayment.amount, is_above_wage
  )
  on conflict on constraint planned_repayments_worker_id_pays_on_key
  do update set amount = excluded.amount, exceeds_wage = excluded.exceeds_wage
  where (planned.amount, planned.exceeds_wage) is distinct from (excluded.amount, excluded.exceeds_wage);
end
$$;

create or replace function private.close_pay_line(brand_id uuid, worker_id uuid, pays_on date) returns boolean
language plpgsql set search_path = ''
as $$
declare
  slip_id uuid := gen_random_uuid();
  line record;
  marked bigint;
begin
  perform private.lock_worker(close_pay_line.brand_id, close_pay_line.worker_id);
  select * into line
  from private.open_pay_lines(close_pay_line.brand_id, close_pay_line.pays_on) as lines
  where lines.worker_id = close_pay_line.worker_id;
  if not found then
    return false;
  end if;

  insert into public.wage_payments (
    id, brand_id, worker_id, pays_on, document_number,
    sewing_wage, finishing_wage, additions, deductions, repayment, new_advances, balance_after,
    account_kind, account_provider, account_number, account_holder
  )
  select
    slip_id, close_pay_line.brand_id, close_pay_line.worker_id, close_pay_line.pays_on,
    private.next_document_number(close_pay_line.brand_id, 'payment_slip'),
    line.sewing_wage, line.finishing_wage, line.additions, line.deductions, line.repayment, line.new_advances,
    line.balance - line.repayment,
    accounts.kind, accounts.provider, accounts.account_number, accounts.account_holder
  from (select) as one
  left join public.worker_payment_accounts as accounts
    on accounts.worker_id = close_pay_line.worker_id and accounts.replaced_at is null;

  update public.sewing_cards as cards set wage_payment_id = slip_id
  where cards.id = any (line.item_ids) and cards.wage_payment_id is null;
  update public.finishing_work_logs as logs set wage_payment_id = slip_id
  where logs.id = any (line.item_ids) and logs.wage_payment_id is null;
  update public.pay_adjustments as adjustments set wage_payment_id = slip_id
  where adjustments.id = any (line.item_ids) and adjustments.wage_payment_id is null;
  update public.deduction_proposals as proposals set wage_payment_id = slip_id
  where proposals.id = any (line.item_ids) and proposals.wage_payment_id is null;
  update public.cash_advance_movements as movements set wage_payment_id = slip_id
  where movements.id = any (line.item_ids) and movements.wage_payment_id is null;

  select coalesce(sum(
    case when items.kind in ('deduction', 'defect') then -items.amount else items.amount end
  ), 0) into marked
  from private.pay_items as items where items.wage_payment_id = slip_id;
  if marked <> line.sewing_wage + line.finishing_wage + line.additions - line.deductions + line.new_advances then
    raise exception 'The wages changed while they were being closed' using errcode = 'WP009';
  end if;

  delete from public.planned_repayments as planned
  where planned.worker_id = close_pay_line.worker_id and planned.pays_on = close_pay_line.pays_on;
  if line.repayment > 0 then
    insert into public.cash_advance_movements (brand_id, worker_id, kind, amount, occurred_on, wage_payment_id)
    values (
      close_pay_line.brand_id, close_pay_line.worker_id, 'repayment', line.repayment, close_pay_line.pays_on, slip_id
    );
  end if;
  return true;
end
$$;

create or replace function public.void_wage_payment(wage_payment_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  slip public.wage_payments := private.lock_wage_payment(void_wage_payment.wage_payment_id);
  given_reason text;
begin
  perform private.require_brand(slip.brand_id, '{sewing}');
  if slip.paid_on is not null then
    raise exception 'This slip was already paid' using errcode = 'WP011';
  end if;
  given_reason := private.require_reason(void_wage_payment.reason);

  update public.cash_advance_movements as movements set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where movements.wage_payment_id = slip.id and movements.kind = 'repayment';
  update public.cash_advance_movements as movements set wage_payment_id = null
  where movements.wage_payment_id = slip.id and movements.kind = 'advance';
  update public.sewing_cards as cards set wage_payment_id = null where cards.wage_payment_id = slip.id;
  update public.finishing_work_logs as logs set wage_payment_id = null where logs.wage_payment_id = slip.id;
  update public.pay_adjustments as adjustments set wage_payment_id = null
  where adjustments.wage_payment_id = slip.id;
  update public.deduction_proposals as proposals set wage_payment_id = null
  where proposals.wage_payment_id = slip.id;
  update public.wage_payments as current_slip set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_slip.id = slip.id;
  if slip.repayment > 0 then
    insert into public.planned_repayments (brand_id, worker_id, pays_on, amount, exceeds_wage)
    values (
      slip.brand_id, slip.worker_id, slip.pays_on, slip.repayment,
      slip.repayment > slip.sewing_wage + slip.finishing_wage + slip.additions - slip.deductions
    )
    on conflict on constraint planned_repayments_worker_id_pays_on_key do nothing;
  end if;
  perform private.refresh_card_wages(slip.brand_id);
  perform private.refresh_finishing_wages(slip.brand_id);
end
$$;

drop function public.list_payroll(uuid, date, text, public.pay_line_status[], uuid, public.payroll_sort);

create function public.list_payroll(
  brand_id uuid,
  pays_on date,
  search text default '',
  only_statuses public.pay_line_status[] default '{}',
  only_worker_id uuid default null,
  sort public.payroll_sort default 'name'
) returns table (
  line_id uuid,
  worker_id uuid,
  worker_code text,
  worker_name text,
  wage_payment_id uuid,
  document_number text,
  status public.pay_line_status,
  card_count integer,
  pieces integer,
  sewing_wage bigint,
  finishing_pieces integer,
  finishing_wage bigint,
  additions bigint,
  deductions bigint,
  waiting_deductions bigint,
  new_advances bigint,
  repayment bigint,
  balance_after bigint,
  transfer_amount bigint,
  has_account boolean,
  account_provider text,
  account_number text,
  account_holder text,
  paid_on date
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_payroll.brand_id, '{sewing,finance}');

  return query
  with lines as (
    select
      slips.id as line_id, slips.worker_id, slips.id as wage_payment_id, slips.document_number,
      (case
        when slips.voided_at is not null then 'voided'
        when slips.paid_on is not null then 'paid'
        else 'unpaid'
      end)::public.pay_line_status as status,
      paid.card_count, paid.pieces,
      slips.sewing_wage, paid.finishing_pieces, slips.finishing_wage, slips.additions, slips.deductions, 0::bigint as waiting_deductions,
      slips.new_advances, slips.repayment, slips.balance_after, slips.transfer_amount,
      slips.account_provider, slips.account_number, slips.account_holder, slips.paid_on
    from public.wage_payments as slips
    cross join lateral (
      select
        count(*) filter (where items.kind = 'card')::integer as card_count,
        coalesce(sum(items.quantity) filter (where items.kind = 'card'), 0)::integer as pieces,
        coalesce(sum(items.quantity) filter (where items.kind = 'finishing'), 0)::integer as finishing_pieces
      from private.pay_items as items
      where items.wage_payment_id = slips.id
    ) as paid
    where slips.brand_id = list_payroll.brand_id and slips.pays_on = list_payroll.pays_on
    union all
    select
      open_lines.worker_id, open_lines.worker_id, null, null, 'open',
      open_lines.card_count, open_lines.pieces,
      open_lines.sewing_wage, open_lines.finishing_pieces, open_lines.finishing_wage,
      open_lines.additions, open_lines.deductions, open_lines.waiting_deductions,
      open_lines.new_advances, open_lines.repayment, open_lines.balance - open_lines.repayment,
      open_lines.sewing_wage + open_lines.finishing_wage + open_lines.additions - open_lines.deductions
        - open_lines.repayment + open_lines.new_advances,
      accounts.provider, accounts.account_number, accounts.account_holder, null
    from private.open_pay_lines(list_payroll.brand_id, list_payroll.pays_on) as open_lines
    left join public.worker_payment_accounts as accounts
      on accounts.worker_id = open_lines.worker_id and accounts.replaced_at is null
  )
  select
    lines.line_id, lines.worker_id, workers.code, workers.name, lines.wage_payment_id, lines.document_number,
    lines.status, lines.card_count, lines.pieces, lines.sewing_wage, lines.finishing_pieces, lines.finishing_wage,
    lines.additions, lines.deductions, lines.waiting_deductions, lines.new_advances, lines.repayment, lines.balance_after, lines.transfer_amount,
    lines.account_number is not null, lines.account_provider, lines.account_number, lines.account_holder,
    lines.paid_on
  from lines
  join public.workers on workers.id = lines.worker_id
  where (list_payroll.only_worker_id is null or lines.worker_id = list_payroll.only_worker_id)
    and (
      workers.name ilike private.search_pattern(list_payroll.search)
      or workers.code ilike private.search_pattern(list_payroll.search)
    )
    and (
      case when cardinality(only_statuses) = 0 then lines.status <> 'voided'
      else lines.status = any (only_statuses) end
    )
  order by
    case sort when 'transfer' then -lines.transfer_amount when 'pieces' then -lines.pieces - lines.finishing_pieces else 0 end,
    lower(case when sort = 'code' then workers.code else workers.name end),
    workers.id,
    lines.document_number nulls first;
end
$$;

drop function public.get_wage_payment(uuid);

create function public.get_wage_payment(wage_payment_id uuid) returns table (
  id uuid,
  brand_id uuid,
  worker_id uuid,
  worker_code text,
  worker_name text,
  pays_on date,
  document_number text,
  sewing_wage bigint,
  finishing_wage bigint,
  additions bigint,
  deductions bigint,
  repayment bigint,
  new_advances bigint,
  balance_after bigint,
  transfer_amount bigint,
  account_provider text,
  account_number text,
  account_holder text,
  paid_on date,
  paid_by_name text,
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
  from public.wage_payments as slips where slips.id = get_wage_payment.wage_payment_id;
  perform private.require_brand(slip_brand_id, '{sewing,finance}');

  return query
  select
    slips.id, slips.brand_id, slips.worker_id, workers.code, workers.name, slips.pays_on, slips.document_number,
    slips.sewing_wage, slips.finishing_wage, slips.additions, slips.deductions, slips.repayment, slips.new_advances,
    slips.balance_after, slips.transfer_amount,
    slips.account_provider, slips.account_number, slips.account_holder,
    slips.paid_on, private.staff_name(slips.paid_by), accounts.name,
    slips.created_at, private.staff_name(slips.created_by),
    slips.voided_at, private.staff_name(slips.voided_by), slips.void_reason
  from public.wage_payments as slips
  join public.workers on workers.id = slips.worker_id
  left join public.cash_accounts as accounts on accounts.id = slips.cash_account_id
  where slips.id = get_wage_payment.wage_payment_id;
end
$$;

create or replace function public.list_payroll_extras(brand_id uuid, pays_on date) returns table (
  id uuid,
  wage_payment_id uuid,
  kind public.pay_item_kind,
  title text,
  amount bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_payroll_extras.brand_id, '{sewing,finance}');

  return query
  select items.id, items.wage_payment_id, items.kind, items.title, items.amount
  from private.pay_items as items
  join public.wage_payments as slips on slips.id = items.wage_payment_id
  where slips.brand_id = list_payroll_extras.brand_id
    and slips.pays_on = list_payroll_extras.pays_on
    and items.kind not in ('card', 'finishing')
  order by items.kind, items.day, items.recorded_at, items.id;
end
$$;

create or replace function public.list_worker_books(
  brand_id uuid,
  first_day date,
  last_day date,
  only_worker_id uuid default null
) returns table (
  worker_id uuid,
  worker_code text,
  worker_name text,
  account_provider text,
  account_number text,
  account_holder text,
  opening_balance bigint,
  weeks jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_worker_books.brand_id, '{sewing,finance}');

  return query
  with entries as (
    select
      slips.worker_id,
      slips.pays_on as week,
      slips.sewing_wage + slips.finishing_wage + slips.additions - slips.deductions as wage,
      0::bigint as advance,
      0::bigint as repayment
    from public.wage_payments as slips
    where slips.brand_id = list_worker_books.brand_id and slips.voided_at is null
    union all
    select
      movements.worker_id,
      movements.occurred_on + ((13 - extract(isodow from movements.occurred_on)::integer) % 7),
      0,
      case when movements.kind in ('opening', 'advance') then movements.amount else 0 end,
      case when movements.kind in ('repayment', 'write_off') then movements.amount else 0 end
    from public.cash_advance_movements as movements
    where movements.brand_id = list_worker_books.brand_id and movements.voided_at is null
  ), by_week as (
    select
      entries.worker_id,
      entries.week,
      sum(entries.wage)::bigint as wage,
      sum(entries.advance)::bigint as advance,
      sum(entries.repayment)::bigint as repayment,
      (sum(sum(entries.advance) - sum(entries.repayment))
        over (partition by entries.worker_id order by entries.week))::bigint as balance
    from entries
    where entries.week <= list_worker_books.last_day
      and (list_worker_books.only_worker_id is null or entries.worker_id = list_worker_books.only_worker_id)
    group by entries.worker_id, entries.week
  )
  select
    workers.id, workers.code, workers.name,
    accounts.provider, accounts.account_number, accounts.account_holder,
    coalesce((
      select earlier.balance from by_week as earlier
      where earlier.worker_id = workers.id and earlier.week < list_worker_books.first_day
      order by earlier.week desc
      limit 1
    ), 0),
    book.weeks
  from (
    select
      by_week.worker_id,
      jsonb_agg(
        jsonb_build_object(
          'pays_on', by_week.week, 'wage', by_week.wage, 'advance', by_week.advance,
          'repayment', by_week.repayment, 'balance', by_week.balance
        )
        order by by_week.week
      ) as weeks
    from by_week
    where by_week.week >= list_worker_books.first_day
    group by by_week.worker_id
  ) as book
  join public.workers on workers.id = book.worker_id
  left join public.worker_payment_accounts as accounts
    on accounts.worker_id = workers.id and accounts.replaced_at is null
  order by lower(workers.name), workers.id;
end
$$;

create or replace function private.count_late_wages(brand_id uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  select count(distinct late.worker_id)::integer
  from (
    select slips.worker_id
    from public.wage_payments as slips
    where slips.brand_id = count_late_wages.brand_id
      and slips.voided_at is null and slips.paid_on is null
      and slips.pays_on < (now() at time zone 'Asia/Jakarta')::date
    union all
    select cards.worker_id
    from public.sewing_cards as cards
    where cards.brand_id = count_late_wages.brand_id
      and cards.worker_id is not null and cards.wage_payment_id is null and cards.voided_at is null
      and cards.handed_in_on <= (now() at time zone 'Asia/Jakarta')::date
        - (extract(isodow from (now() at time zone 'Asia/Jakarta')::date)::integer % 7) - 1
    union all
    select logs.worker_id
    from public.finishing_work_logs as logs
    where logs.brand_id = count_late_wages.brand_id
      and logs.wage_payment_id is null and logs.voided_at is null
      and logs.worked_on <= (now() at time zone 'Asia/Jakarta')::date
        - (extract(isodow from (now() at time zone 'Asia/Jakarta')::date)::integer % 7) - 1
  ) as late
$$;

create or replace function public.list_deductions(
  brand_id uuid,
  only_decisions public.deduction_decision[] default '{}',
  search text default '',
  inspected_from date default null,
  inspected_until date default null,
  sort public.amount_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  sewing_card_id uuid,
  card_number text,
  model_code text,
  size_name text,
  worker_code text,
  worker_name text,
  reasons text,
  inspected_on date,
  quantity integer,
  amount bigint,
  decision public.deduction_decision,
  decided_by_name text,
  note text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_deductions.search);
begin
  perform private.require_brand(list_deductions.brand_id, '{sewing,finance}');

  return query
  with sorted as (
    select
      proposals.id,
      cards.id as sewing_card_id,
      cards.number as card_number,
      cards.model_code,
      cards.size_name,
      workers.code as worker_code,
      workers.name as worker_name,
      sources.reasons,
      sources.found_on as inspected_on,
      proposals.quantity,
      proposals.amount,
      proposals.decision,
      proposals.decided_by,
      proposals.note,
      case when sort = 'name' then lower(workers.name) else '' end as text_key,
      case when sort = 'amount' then -proposals.amount else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from proposals.created_at) as time_key
    from public.deduction_proposals as proposals
    join private.deduction_sources as sources on sources.deduction_proposal_id = proposals.id
    join private.sewing_card_details as cards on cards.id = sources.sewing_card_id
    join public.workers on workers.id = proposals.worker_id
    where proposals.brand_id = list_deductions.brand_id
      and proposals.voided_at is null
  )
  select
    sorted.id, sorted.sewing_card_id, sorted.card_number, sorted.model_code, sorted.size_name,
    sorted.worker_code, sorted.worker_name, sorted.reasons, sorted.inspected_on, sorted.quantity,
    sorted.amount, sorted.decision, private.staff_name(sorted.decided_by), sorted.note
  from sorted
  where concat_ws(' ', sorted.card_number, sorted.model_code, sorted.worker_code, sorted.worker_name) ilike pattern
    and (cardinality(only_decisions) = 0 or sorted.decision = any (only_decisions))
    and (inspected_from is null or sorted.inspected_on >= inspected_from)
    and (inspected_until is null or sorted.inspected_on <= inspected_until)
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.time_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create type public.cost_basis as enum ('per_piece', 'total');
create type public.cost_status as enum ('provisional', 'final');
create type public.cost_sort as enum ('newest', 'code', 'unit_cost', 'reject_loss');

create table public.product_model_costs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null unique,
  basis public.cost_basis not null,
  lining_cost bigint not null default 0 check (lining_cost between 0 and 100000000000),
  embroidery_cost bigint not null default 0 check (embroidery_cost between 0 and 100000000000),
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id)
);

create index product_model_costs_brand_id_idx on public.product_model_costs (brand_id);
create index product_model_costs_created_by_idx on public.product_model_costs (created_by);

alter table public.product_model_costs enable row level security;
grant select (id, brand_id, product_model_id, basis, note, created_at, created_by)
on public.product_model_costs to authenticated;
create policy "managers read model costs of their brands" on public.product_model_costs for select to authenticated
using (brand_id in (select private.managed_brand_ids()));
create trigger write_audit_log after insert or update or delete on public.product_model_costs
for each row execute function private.write_audit_log('product_model_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('product_model_costs', 'lining_cost', 'view_cost'),
  ('product_model_costs', 'embroidery_cost', 'view_cost');
insert into private.draft_forms (form_name, roles, secret_fields) values
  ('product_costs', '{}', '{"lining_cost": "view_cost", "embroidery_cost": "view_cost"}');

create or replace view private.product_model_costs as
  select
    models.id as product_model_id,
    models.brand_id,
    coalesce(cut.pieces, 0) as pieces,
    coalesce(fabric.cost, 0) as fabric_cost,
    round(spent.total::numeric / nullif(divided.pieces, 0))::bigint as unit_cost,
    coalesce(supply.cost, 0) as supply_cost,
    coalesce(sewing.cost, 0) as sewing_cost,
    coalesce(extra.lining, 0) as lining_cost,
    coalesce(extra.embroidery, 0) as embroidery_cost,
    coalesce(finishing.cost, 0) as finishing_cost,
    spent.total as total_cost,
    outcome.passed,
    outcome.rejected,
    outcome.is_final,
    case when outcome.is_final then
      round(spent.total::numeric / nullif(outcome.passed, 0) - spent.total::numeric / nullif(cut.pieces, 0))::bigint
    end as reject_loss
  from public.product_models as models
  left join lateral (
    select sum(results.quantity)::integer as pieces
    from public.cutting_results as results
    where results.product_model_id = models.id
  ) as cut on true
  left join lateral (
    select sum(round(usages.quantity * lots.unit_price))::bigint as cost
    from public.fabric_usages as usages
    join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
    where usages.product_model_id = models.id
  ) as fabric on true
  left join lateral (
    select sum(round(taken.quantity * lots.total_price / lots.quantity))::bigint as cost
    from public.supply_usages as usages
    join public.supply_usage_lots as taken on taken.supply_usage_id = usages.id
    join public.supply_lots as lots on lots.id = taken.supply_lot_id
    where usages.product_model_id = models.id and usages.voided_at is null
  ) as supply on true
  left join lateral (
    select sum(parts.quantity * cards.wage_rate)::bigint as cost
    from public.sewing_cards as cards
    join public.sewing_card_items as parts on parts.sewing_card_id = cards.id
    where cards.product_model_id = models.id and cards.voided_at is null
  ) as sewing on true
  left join lateral (
    select
      costs.lining_cost * factor.pieces as lining,
      costs.embroidery_cost * factor.pieces as embroidery
    from public.product_model_costs as costs
    cross join lateral (
      select case costs.basis when 'per_piece' then coalesce(cut.pieces, 0) else 1 end as pieces
    ) as factor
    where costs.product_model_id = models.id
  ) as extra on true
  left join lateral (
    select sum(logs.quantity * logs.rate)::bigint as cost
    from public.finishing_work_logs as logs
    where logs.product_model_id = models.id and logs.voided_at is null
  ) as finishing on true
  cross join lateral (
    select
      coalesce(fabric.cost, 0) + coalesce(supply.cost, 0) + coalesce(sewing.cost, 0) + coalesce(extra.lining, 0)
        + coalesce(extra.embroidery, 0) + coalesce(finishing.cost, 0) as total
  ) as spent
  cross join lateral (
    select
      counted.passed,
      counted.rejected,
      coalesce(cut.pieces, 0) > 0 and counted.passed + counted.rejected = cut.pieces as is_final
    from (
      select
        (
          select coalesce(sum(lines.received_quantity), 0)::integer
          from public.finishing_batches as batches
          join public.finishing_batch_items as lines on lines.finishing_batch_id = batches.id
          join public.product_items as items on items.id = lines.product_item_id
          where items.product_model_id = models.id and batches.voided_at is null
        ) as passed,
        (
          select coalesce(sum(lines.quantity), 0)::integer
          from public.sewing_cards as cards
          join public.inspections on inspections.sewing_card_id = cards.id and inspections.voided_at is null
          join public.inspection_items as lines
            on lines.inspection_id = inspections.id and lines.outcome = 'rejected'
          where cards.product_model_id = models.id
        ) + (
          select coalesce(sum(defects.quantity), 0)::integer
          from public.finishing_defects as defects
          join public.product_items as items on items.id = defects.product_item_id
          where items.product_model_id = models.id and defects.outcome = 'rejected' and defects.voided_at is null
        ) as rejected
    ) as counted
  ) as outcome
  cross join lateral (
    select case when outcome.is_final then outcome.passed else cut.pieces end as pieces
  ) as divided;

create or replace function public.get_product_model_cost(product_model_id uuid) returns table (
  pieces integer,
  fabric_cost bigint,
  supply_cost bigint,
  total_cost bigint,
  unit_cost bigint
)
language sql stable security definer set search_path = ''
as $$
  select costs.pieces, costs.fabric_cost, costs.supply_cost, costs.total_cost, costs.unit_cost
  from private.product_model_costs as costs
  where costs.product_model_id = get_product_model_cost.product_model_id
    and private.holds_permission(costs.brand_id, 'view_cost')
$$;

create function public.save_product_costs(
  product_model_id uuid,
  basis public.cost_basis,
  lining_cost bigint,
  embroidery_cost bigint,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model_brand_id uuid;
begin
  select models.brand_id into model_brand_id
  from public.product_models as models where models.id = save_product_costs.product_model_id;
  perform private.require_brand(model_brand_id, '{}');
  perform private.require_permission(model_brand_id, 'view_cost');
  perform private.lock_kept_model(model_brand_id, save_product_costs.product_model_id);

  insert into public.product_model_costs as kept (
    brand_id, product_model_id, basis, lining_cost, embroidery_cost, note
  )
  values (
    model_brand_id, save_product_costs.product_model_id, save_product_costs.basis,
    coalesce(save_product_costs.lining_cost, 0), coalesce(save_product_costs.embroidery_cost, 0),
    private.clean_text(save_product_costs.note)
  )
  on conflict on constraint product_model_costs_product_model_id_key do update set
    basis = excluded.basis,
    lining_cost = excluded.lining_cost,
    embroidery_cost = excluded.embroidery_cost,
    note = excluded.note;

  perform private.finish_draft(save_product_costs.draft_id, save_product_costs.editing_key);
end
$$;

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
    costs.finishing_cost, costs.total_cost, costs.unit_cost, costs.reject_loss,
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
  from private.product_model_costs as costs
  join public.product_models as models on models.id = costs.product_model_id
  where costs.product_model_id = get_product_costs.product_model_id
    and private.holds_permission(costs.brand_id, 'view_cost')
$$;

create function public.list_product_costs(
  brand_id uuid,
  search text default '',
  only_statuses public.cost_status[] default '{}',
  only_with_loss boolean default null,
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
  reject_loss bigint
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
        when 'unit_cost' then -coalesce(costs.unit_cost, 0)
        when 'reject_loss' then -coalesce(costs.reject_loss, 0)
        when 'newest' then -extract(epoch from models.cut_on)
        else 0
      end as number_key,
      case when sort = 'newest' then -extract(epoch from models.created_at) else 0 end as time_key
    from public.product_models as models
    join private.product_model_costs as costs on costs.product_model_id = models.id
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
    sorted.reject_loss
  from sorted
  where (cardinality(only_statuses) = 0 or sorted.status = any (only_statuses))
    and (only_with_loss is null or only_with_loss = (sorted.rejected > 0))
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

create function private.finishing_waiting(brand_id uuid) returns table (
  kind public.waiting_kind,
  amount integer
)
language sql stable security definer set search_path = ''
as $$
  select 'finishing_goods'::public.waiting_kind, count(*)::integer
  from public.finishing_batches as batches
  where batches.brand_id = finishing_waiting.brand_id
    and batches.received_at is null
    and batches.voided_at is null
    and private.awaits_deliveries(batches.brand_id, batches.location_id)
  having count(*) > 0
  union all
  select 'finishing_work'::public.waiting_kind, count(*)::integer
  from private.finishing_models as models
  where models.brand_id = finishing_waiting.brand_id
    and models.stage = 'at_finishing'
    and exists (
      select from public.staff_brand_roles as roles
      where roles.staff_id = (select private.current_staff_id())
        and roles.brand_id = finishing_waiting.brand_id
        and roles.role = 'finishing'
    )
  having count(*) > 0
$$;

create or replace function public.my_waiting_work(brand_id uuid) returns table (
  kind public.waiting_kind,
  amount integer
)
language sql stable set search_path = ''
as $$
  select 'staff_approval'::public.waiting_kind, count(*)::integer
  from public.staff
  where staff.status = 'pending'
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
  union all
  select 'incoming_delivery'::public.waiting_kind, count(*)::integer
  from public.delivery_notes as notes
  where notes.brand_id = my_waiting_work.brand_id
    and notes.received_at is null
    and notes.voided_at is null
    and private.awaits_deliveries(notes.brand_id, notes.to_location_id)
  having count(*) > 0
  union all
  select 'delivery_difference'::public.waiting_kind, count(distinct lines.delivery_note_id)::integer
  from public.delivery_note_items as lines
  where lines.brand_id = my_waiting_work.brand_id
    and lines.received_quantity <> lines.sent_quantity
    and lines.settlement is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
  union all
  select 'stock_count'::public.waiting_kind, count(*)::integer
  from public.stock_counts as counts
  where counts.brand_id = my_waiting_work.brand_id
    and counts.finished_at is null
    and counts.voided_at is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
  union all
  select 'deduction'::public.waiting_kind, count(*)::integer
  from public.deduction_proposals as proposals
  where proposals.brand_id = my_waiting_work.brand_id
    and proposals.decision = 'pending'
    and proposals.voided_at is null
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
  union all
  select 'unpaid_wage'::public.waiting_kind, late.amount
  from (
    select private.count_late_wages(my_waiting_work.brand_id) as amount
    where my_waiting_work.brand_id in (select private.brand_ids_with_role('{sewing}'))
  ) as late
  where late.amount > 0
  union all
  select 'password_request'::public.waiting_kind, count(*)::integer
  from private.answerable_password_requests(my_waiting_work.brand_id, '{waiting}')
  having count(*) > 0
  union all
  select 'uncut_work_order'::public.waiting_kind, count(*)::integer
  from public.work_orders as orders
  where orders.brand_id = my_waiting_work.brand_id
    and orders.voided_at is null
    and not exists (
      select from public.product_models as models
      where models.work_order_id = orders.id and models.voided_at is null
    )
    and orders.ordered_on <= (now() at time zone 'Asia/Jakarta')::date
    and my_waiting_work.brand_id in (select private.brand_ids_with_role('{cutting,fabric_warehouse}'))
  having count(*) > 0
  union all
  select waiting.kind, waiting.amount from private.finishing_waiting(my_waiting_work.brand_id) as waiting
  where waiting.kind in ('finishing_goods', 'finishing_work')
$$;

create or replace function private.searchable_kinds(brand_id uuid) returns public.search_kind[]
language sql stable security definer set search_path = ''
as $$
  select array(
    select opened.kind
    from (values
      ('{cutting,fabric_warehouse,distribution,cashier,finishing,finance}'::public.staff_role[], '{product}'::public.search_kind[]),
      ('{cutting,fabric_warehouse,sewing}', '{work_order}'),
      ('{sewing,finance}', '{model_to_sew,sewing_card,worker,cash_advance,wage_payment}'),
      ('{fabric_warehouse,cutting,finance}', '{fabric,fabric_purchase}'),
      ('{finance}', '{supply,supply_purchase}'),
      ('{fabric_warehouse,finance}', '{supplier}'),
      ('{distribution,cashier,finishing,finance}', '{delivery_note,finishing_batch,stock_count,stock_opening}'),
      ('{fabric_warehouse}', '{color}'),
      (
        '{}',
        '{staff,sewing_workshop,cutter,location,size,cash_account,reject_reason,finishing_task,fabric_type,supply_type}'
      )
    ) as access (roles, kinds)
    cross join unnest(access.kinds) as opened (kind)
    where searchable_kinds.brand_id in (select private.brand_ids_with_role(access.roles))
  )
$$;

do $$
begin
  execute 'create or replace view private.searchable_records as '
    || rtrim(pg_get_viewdef('private.searchable_records'::regclass), ';')
    || $records$
      union all
      select
        batches.brand_id,
        'finishing_batch'::public.search_kind,
        batches.id,
        batches.document_number,
        locations.name,
        goods.codes,
        null,
        (batches.created_at at time zone 'Asia/Jakarta')::date,
        (case when batches.voided_at is null then 'in_use' else 'voided' end)::public.search_state
      from public.finishing_batches as batches
      join public.locations on locations.id = batches.location_id
      cross join lateral (
        select string_agg(distinct models.code, ' ') as codes
        from public.finishing_batch_items as lines
        join public.product_items as items on items.id = lines.product_item_id
        join public.product_models as models on models.id = items.product_model_id
        where lines.finishing_batch_id = batches.id
      ) as goods
      union all
      select
        tasks.brand_id,
        'finishing_task'::public.search_kind,
        tasks.id,
        null,
        tasks.name,
        null,
        null,
        null,
        (case when tasks.archived_at is null then 'in_use' else 'archived' end)::public.search_state
      from public.finishing_tasks as tasks
    $records$;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function private.finishing_waiting(uuid) to authenticated;
revoke execute on function public.list_payroll, public.get_wage_payment from public, anon;
grant execute on function
  public.list_payroll, public.get_wage_payment, public.save_product_costs, public.get_product_costs,
  public.list_product_costs
to authenticated;
