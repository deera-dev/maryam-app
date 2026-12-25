create type public.cash_advance_kind as enum ('opening', 'advance', 'repayment', 'write_off');
create type public.pay_direction as enum ('addition', 'deduction');
create type public.pay_line_status as enum ('open', 'unpaid', 'paid', 'voided');
create type public.pay_item_kind as enum ('card', 'addition', 'deduction', 'defect', 'advance');
create type public.pay_adjustment_status as enum ('waiting', 'used', 'voided');
create type public.cash_advance_status as enum ('running', 'settled');
create type public.cash_advance_sort as enum ('newest', 'largest', 'name');

insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, 'cash_advance', 'KB' from public.brands
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id and taken.prefix = 'KB'
);

create table public.wage_payments (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  worker_id uuid not null,
  pays_on date not null check (extract(isodow from pays_on) = 6),
  document_number text not null,
  sewing_wage bigint not null check (sewing_wage >= 0),
  additions bigint not null check (additions >= 0),
  deductions bigint not null check (deductions >= 0),
  repayment bigint not null check (repayment >= 0),
  new_advances bigint not null check (new_advances >= 0),
  balance_after bigint not null,
  transfer_amount bigint not null generated always as (
    sewing_wage + additions - deductions - repayment + new_advances
  ) stored check (transfer_amount >= 0),
  account_kind public.payment_account_kind,
  account_provider text,
  account_number text,
  account_holder text,
  paid_on date,
  paid_at timestamptz,
  paid_by uuid references public.staff (id),
  cash_account_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  foreign key (worker_id, brand_id) references public.workers (id, brand_id),
  foreign key (cash_account_id, brand_id) references public.cash_accounts (id, brand_id),
  check (num_nonnulls(paid_on, paid_at) in (0, 2)),
  check (voided_at is null or paid_on is null),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index wage_payments_brand_id_pays_on_idx on public.wage_payments (brand_id, pays_on desc);
create index wage_payments_worker_id_idx on public.wage_payments (worker_id, brand_id);
create index wage_payments_cash_account_id_idx on public.wage_payments (cash_account_id, brand_id);
create index wage_payments_paid_by_idx on public.wage_payments (paid_by);
create index wage_payments_created_by_idx on public.wage_payments (created_by);
create index wage_payments_voided_by_idx on public.wage_payments (voided_by);

create table public.cash_advance_movements (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  worker_id uuid not null,
  kind public.cash_advance_kind not null,
  amount bigint not null check (amount > 0),
  occurred_on date not null,
  document_number text,
  note text check (length(note) <= 500),
  cash_account_id uuid,
  wage_payment_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  foreign key (worker_id, brand_id) references public.workers (id, brand_id),
  foreign key (cash_account_id, brand_id) references public.cash_accounts (id, brand_id),
  foreign key (wage_payment_id, brand_id) references public.wage_payments (id, brand_id),
  check (num_nonnulls(cash_account_id, wage_payment_id) <= 1),
  check (cash_account_id is null or document_number is not null),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index cash_advance_movements_brand_id_occurred_on_idx on public.cash_advance_movements (brand_id, occurred_on desc);
create index cash_advance_movements_worker_id_idx on public.cash_advance_movements (worker_id, brand_id);
create index cash_advance_movements_cash_account_id_idx on public.cash_advance_movements (cash_account_id, brand_id);
create index cash_advance_movements_wage_payment_id_idx on public.cash_advance_movements (wage_payment_id, brand_id);
create index cash_advance_movements_created_by_idx on public.cash_advance_movements (created_by);
create index cash_advance_movements_voided_by_idx on public.cash_advance_movements (voided_by);

create table public.pay_adjustments (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  worker_id uuid not null,
  direction public.pay_direction not null,
  amount bigint not null check (amount between 1 and 1000000000),
  reason text not null check (length(trim(reason)) between 1 and 200),
  occurred_on date not null,
  wage_payment_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  foreign key (worker_id, brand_id) references public.workers (id, brand_id),
  foreign key (wage_payment_id, brand_id) references public.wage_payments (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index pay_adjustments_brand_id_occurred_on_idx on public.pay_adjustments (brand_id, occurred_on desc);
create index pay_adjustments_worker_id_idx on public.pay_adjustments (worker_id, brand_id);
create index pay_adjustments_wage_payment_id_idx on public.pay_adjustments (wage_payment_id, brand_id);
create index pay_adjustments_created_by_idx on public.pay_adjustments (created_by);
create index pay_adjustments_voided_by_idx on public.pay_adjustments (voided_by);

create table public.planned_repayments (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  worker_id uuid not null,
  pays_on date not null,
  amount bigint not null check (amount >= 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (worker_id, pays_on),
  foreign key (worker_id, brand_id) references public.workers (id, brand_id)
);

create index planned_repayments_brand_id_idx on public.planned_repayments (brand_id);
create index planned_repayments_worker_id_idx on public.planned_repayments (worker_id, brand_id);
create index planned_repayments_created_by_idx on public.planned_repayments (created_by);

alter table public.sewing_cards
  add column wage_payment_id uuid,
  add foreign key (wage_payment_id, brand_id) references public.wage_payments (id, brand_id);
create index sewing_cards_wage_payment_id_idx on public.sewing_cards (wage_payment_id, brand_id);
alter table public.deduction_proposals
  add column wage_payment_id uuid,
  add foreign key (wage_payment_id, brand_id) references public.wage_payments (id, brand_id);
create index deduction_proposals_wage_payment_id_idx on public.deduction_proposals (wage_payment_id, brand_id);

alter table public.wage_payments enable row level security;
alter table public.cash_advance_movements enable row level security;
alter table public.pay_adjustments enable row level security;
alter table public.planned_repayments enable row level security;

grant select on
  public.wage_payments, public.cash_advance_movements, public.pay_adjustments, public.planned_repayments
to authenticated;

create policy "payers read wage payments of their brands" on public.wage_payments for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));
create policy "payers read cash advances of their brands" on public.cash_advance_movements for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));
create policy "payers read pay adjustments of their brands" on public.pay_adjustments for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));
create policy "payers read planned repayments of their brands" on public.planned_repayments for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));

create trigger write_audit_log after insert or update or delete on public.wage_payments
for each row execute function private.write_audit_log('worker_id');
create trigger write_audit_log after insert or update or delete on public.cash_advance_movements
for each row execute function private.write_audit_log('worker_id');
create trigger write_audit_log after insert or update or delete on public.pay_adjustments
for each row execute function private.write_audit_log('worker_id');
create trigger write_audit_log after insert or update or delete on public.planned_repayments
for each row execute function private.write_audit_log('worker_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('wage_payments', 'sewing_wage', 'view_salary'),
  ('wage_payments', 'additions', 'view_salary'),
  ('wage_payments', 'deductions', 'view_salary'),
  ('wage_payments', 'repayment', 'view_salary'),
  ('wage_payments', 'new_advances', 'view_salary'),
  ('wage_payments', 'balance_after', 'view_salary'),
  ('wage_payments', 'transfer_amount', 'view_salary'),
  ('wage_payments', 'account_number', 'view_salary'),
  ('cash_advance_movements', 'amount', 'view_salary'),
  ('pay_adjustments', 'amount', 'view_salary'),
  ('planned_repayments', 'amount', 'view_salary'),
  ('sewing_cards', 'wage_payment_id', 'view_salary'),
  ('deduction_proposals', 'wage_payment_id', 'view_salary'),
  ('cash_advance_movements', 'wage_payment_id', 'view_salary'),
  ('pay_adjustments', 'wage_payment_id', 'view_salary');

create function private.keep_paid_card() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  raise exception 'This card is already on a wage slip' using errcode = 'KJ014';
end
$$;

create trigger keep_paid_card before update of worker_id, sewing_workshop_id, handed_in_on, wage_rate, voided_at
on public.sewing_cards
for each row when (
  old.wage_payment_id is not null and new.wage_payment_id is not null
  and (old.worker_id, old.sewing_workshop_id, old.handed_in_on, old.wage_rate, old.voided_at)
  is distinct from (new.worker_id, new.sewing_workshop_id, new.handed_in_on, new.wage_rate, new.voided_at)
)
execute function private.keep_paid_card();

create function private.keep_paid_deduction() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  raise exception 'This deduction is already on a wage slip' using errcode = 'WP001';
end
$$;

create trigger keep_paid_deduction before update of decision, voided_at on public.deduction_proposals
for each row when (
  old.wage_payment_id is not null and new.wage_payment_id is not null
  and (old.decision, old.voided_at) is distinct from (new.decision, new.voided_at)
)
execute function private.keep_paid_deduction();

create or replace function private.refresh_card_wages(brand_id uuid, product_model_id uuid default null) returns void
language sql set search_path = ''
as $$
  update public.sewing_cards as cards
  set wage_rate = private.sewing_wage_on(cards.product_model_id, cards.sewing_workshop_id, cards.taken_on)
  where cards.brand_id = refresh_card_wages.brand_id
    and (refresh_card_wages.product_model_id is null or cards.product_model_id = refresh_card_wages.product_model_id)
    and cards.voided_at is null
    and cards.wage_payment_id is null
    and cards.wage_rate <> private.sewing_wage_on(cards.product_model_id, cards.sewing_workshop_id, cards.taken_on)
$$;

create function private.advance_balance(worker_id uuid) returns bigint
language sql stable set search_path = ''
as $$
  select coalesce(sum(
    case when movements.kind in ('opening', 'advance') then movements.amount else -movements.amount end
  ), 0)::bigint
  from public.cash_advance_movements as movements
  where movements.worker_id = advance_balance.worker_id and movements.voided_at is null
$$;

create function private.lock_worker(brand_id uuid, worker_id uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  perform from public.workers
  where workers.id = lock_worker.worker_id and workers.brand_id = lock_worker.brand_id
  for update;
  if not found then
    raise exception 'This worker belongs to another brand' using errcode = '42501';
  end if;
end
$$;

create function private.move_cash(
  brand_id uuid,
  cash_account_id uuid,
  amount bigint,
  occurred_on date,
  document_number text,
  source_type public.money_source,
  source_id uuid
) returns void
language plpgsql set search_path = ''
as $$
begin
  if not exists (
    select from public.cash_accounts as accounts
    where accounts.id = move_cash.cash_account_id
      and accounts.brand_id = move_cash.brand_id
      and accounts.archived_at is null
  ) then
    raise exception 'This cash account is not in use' using errcode = '42501';
  end if;
  insert into public.cash_movements (
    brand_id, cash_account_id, amount, occurred_on, document_number, source_type, source_id
  )
  values (
    move_cash.brand_id, move_cash.cash_account_id, move_cash.amount, move_cash.occurred_on,
    move_cash.document_number, move_cash.source_type, move_cash.source_id
  );
end
$$;

create function private.reverse_cash(source_type public.money_source, source_id uuid) returns void
language sql set search_path = ''
as $$
  insert into public.cash_movements (
    brand_id, cash_account_id, amount, occurred_on, document_number, source_type, source_id, reversed_movement_id
  )
  select
    movements.brand_id, movements.cash_account_id, -movements.amount, (now() at time zone 'Asia/Jakarta')::date,
    movements.document_number, movements.source_type, movements.source_id, movements.id
  from public.cash_movements as movements
  where movements.source_type = reverse_cash.source_type
    and movements.source_id = reverse_cash.source_id
    and movements.reversed_movement_id is null
    and not exists (
      select from public.cash_movements as reversals where reversals.reversed_movement_id = movements.id
    )
$$;

create function private.require_past(day date) returns void
language plpgsql set search_path = ''
as $$
begin
  if require_past.day is null or require_past.day > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'This day is still to come' using errcode = 'WP002';
  end if;
end
$$;

create function public.record_cash_advance(
  brand_id uuid,
  worker_id uuid,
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
  new_id uuid := gen_random_uuid();
  new_number text;
begin
  perform private.require_brand(record_cash_advance.brand_id, '{sewing}');
  if record_cash_advance.kind in ('opening', 'write_off')
    and record_cash_advance.brand_id not in (select private.owned_brand_ids()) then
    raise exception 'Only an owner does this' using errcode = '42501';
  end if;
  perform private.require_past(record_cash_advance.occurred_on);
  perform private.lock_worker(record_cash_advance.brand_id, record_cash_advance.worker_id);
  if record_cash_advance.kind in ('repayment', 'write_off')
    and record_cash_advance.amount > private.advance_balance(record_cash_advance.worker_id) then
    raise exception 'This is more than what is still owed' using errcode = 'WP003';
  end if;
  if record_cash_advance.kind = 'repayment' and record_cash_advance.cash_account_id is null then
    raise exception 'A repayment goes into a cash account' using errcode = 'WP004';
  end if;
  if record_cash_advance.kind in ('advance', 'repayment') then
    new_number := private.next_document_number(record_cash_advance.brand_id, 'cash_advance');
  end if;

  insert into public.cash_advance_movements (
    id, brand_id, worker_id, kind, amount, occurred_on, document_number, note, cash_account_id
  )
  values (
    new_id,
    record_cash_advance.brand_id,
    record_cash_advance.worker_id,
    record_cash_advance.kind,
    record_cash_advance.amount,
    record_cash_advance.occurred_on,
    new_number,
    private.clean_text(record_cash_advance.note),
    case when record_cash_advance.kind in ('advance', 'repayment') then record_cash_advance.cash_account_id end
  );
  if new_number is not null and record_cash_advance.cash_account_id is not null then
    perform private.move_cash(
      record_cash_advance.brand_id,
      record_cash_advance.cash_account_id,
      case when record_cash_advance.kind = 'advance' then -1 else 1 end * record_cash_advance.amount,
      record_cash_advance.occurred_on,
      new_number,
      'cash_advance',
      new_id
    );
  end if;
  perform private.finish_draft(record_cash_advance.draft_id, record_cash_advance.editing_key);
end
$$;

create function public.void_cash_advance(cash_advance_movement_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  movement public.cash_advance_movements;
  given_reason text;
begin
  select * into movement from public.cash_advance_movements as movements
  where movements.id = void_cash_advance.cash_advance_movement_id;
  perform private.require_brand(movement.brand_id, '{sewing}');
  perform private.lock_worker(movement.brand_id, movement.worker_id);
  select * into movement from public.cash_advance_movements as movements
  where movements.id = void_cash_advance.cash_advance_movement_id for update;

  if movement.voided_at is not null then
    raise exception 'This was already voided' using errcode = 'WP005';
  end if;
  if movement.wage_payment_id is not null then
    raise exception 'This is already on a wage slip' using errcode = 'WP001';
  end if;
  if movement.kind = 'write_off' and movement.brand_id not in (select private.owned_brand_ids()) then
    raise exception 'Only an owner does this' using errcode = '42501';
  end if;
  if movement.kind in ('opening', 'advance') and movement.amount > private.advance_balance(movement.worker_id) then
    raise exception 'A part of this was already paid back' using errcode = 'WP006';
  end if;
  given_reason := private.require_reason(void_cash_advance.reason);

  update public.cash_advance_movements as current_movement set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_movement.id = movement.id;
  perform private.reverse_cash('cash_advance', movement.id);
end
$$;

create function public.record_pay_adjustment(
  brand_id uuid,
  worker_id uuid,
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
  perform private.require_brand(record_pay_adjustment.brand_id, '{sewing,finance}');
  perform private.require_past(record_pay_adjustment.occurred_on);
  perform private.lock_worker(record_pay_adjustment.brand_id, record_pay_adjustment.worker_id);
  insert into public.pay_adjustments (brand_id, worker_id, direction, amount, reason, occurred_on)
  values (
    record_pay_adjustment.brand_id,
    record_pay_adjustment.worker_id,
    record_pay_adjustment.direction,
    record_pay_adjustment.amount,
    trim(record_pay_adjustment.reason),
    record_pay_adjustment.occurred_on
  );
  perform private.finish_draft(record_pay_adjustment.draft_id, record_pay_adjustment.editing_key);
end
$$;

create function public.void_pay_adjustment(pay_adjustment_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  adjustment public.pay_adjustments;
  given_reason text;
begin
  select * into adjustment from public.pay_adjustments as adjustments
  where adjustments.id = void_pay_adjustment.pay_adjustment_id for update;
  perform private.require_brand(adjustment.brand_id, '{sewing,finance}');
  if adjustment.voided_at is not null then
    raise exception 'This was already voided' using errcode = 'WP005';
  end if;
  if adjustment.wage_payment_id is not null then
    raise exception 'This is already on a wage slip' using errcode = 'WP001';
  end if;
  given_reason := private.require_reason(void_pay_adjustment.reason);
  update public.pay_adjustments as current_adjustment set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_adjustment.id = adjustment.id;
end
$$;

create view private.pay_items with (security_invoker = true) as
  select
    cards.brand_id,
    cards.worker_id,
    'card'::public.pay_item_kind as kind,
    cards.id,
    cards.handed_in_on as day,
    cards.quantity * cards.wage_rate as amount,
    cards.handed_in_at as recorded_at,
    kept.wage_payment_id,
    cards.number as title,
    concat_ws(' ', cards.model_code, cards.size_name) as detail,
    cards.quantity::integer as quantity,
    cards.wage_rate as unit_wage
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
    null
  from public.deduction_proposals as proposals
  join public.inspections on inspections.id = proposals.inspection_id
  join private.sewing_card_details as cards on cards.id = inspections.sewing_card_id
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
    null
  from public.cash_advance_movements as movements
  where movements.kind = 'advance' and movements.voided_at is null and movements.cash_account_id is null;

create function private.due_items(brand_id uuid, pays_on date) returns table (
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
      coalesce(sum(items.amount) filter (where items.kind in ('card', 'addition'))
        over (partition by items.worker_id), 0) as earned,
      sum(items.amount) filter (where items.kind in ('deduction', 'defect'))
        over (partition by items.worker_id order by items.recorded_at, items.amount, items.id) as deducted
    from private.pay_items as items
    where items.brand_id = due_items.brand_id
      and items.wage_payment_id is null
      and items.day <= due_items.pays_on
  ) as due
$$;

create function private.open_pay_lines(brand_id uuid, pays_on date) returns table (
  worker_id uuid,
  card_count integer,
  pieces integer,
  sewing_wage bigint,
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
    lines.worker_id, lines.card_count, lines.pieces, lines.sewing_wage, lines.additions, lines.deductions,
    lines.waiting_deductions, lines.new_advances, lines.balance,
    least(
      coalesce(
        (
          select planned.amount from public.planned_repayments as planned
          where planned.worker_id = lines.worker_id and planned.pays_on = open_pay_lines.pays_on
        ),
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
      lines.sewing_wage + lines.additions - lines.deductions
    ),
    lines.item_ids
  from lines
  where lines.sewing_wage + lines.additions + lines.new_advances > 0
$$;

create function private.require_payday(pays_on date) returns void
language plpgsql set search_path = ''
as $$
begin
  if require_payday.pays_on is null
    or extract(isodow from require_payday.pays_on) <> 6
    or require_payday.pays_on > (now() at time zone 'Asia/Jakarta')::date + 6 then
    raise exception 'Wages are paid on a Saturday, this week at the latest' using errcode = 'WP007';
  end if;
end
$$;

create function public.plan_repayment(brand_id uuid, worker_id uuid, pays_on date, amount bigint) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  net_wage bigint;
begin
  perform private.require_brand(plan_repayment.brand_id, '{sewing}');
  perform private.require_payday(plan_repayment.pays_on);
  perform private.lock_worker(plan_repayment.brand_id, plan_repayment.worker_id);
  if plan_repayment.amount > private.advance_balance(plan_repayment.worker_id) then
    raise exception 'This is more than what is still owed' using errcode = 'WP003';
  end if;
  select lines.sewing_wage + lines.additions - lines.deductions into net_wage
  from private.open_pay_lines(plan_repayment.brand_id, plan_repayment.pays_on) as lines
  where lines.worker_id = plan_repayment.worker_id;
  if plan_repayment.amount > coalesce(net_wage, 0) then
    raise exception 'This is more than the wage' using errcode = 'WP008';
  end if;

  insert into public.planned_repayments as planned (brand_id, worker_id, pays_on, amount)
  values (plan_repayment.brand_id, plan_repayment.worker_id, plan_repayment.pays_on, plan_repayment.amount)
  on conflict on constraint planned_repayments_worker_id_pays_on_key do update set amount = excluded.amount
  where planned.amount <> excluded.amount;
end
$$;

create function private.close_pay_line(brand_id uuid, worker_id uuid, pays_on date) returns boolean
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
    sewing_wage, additions, deductions, repayment, new_advances, balance_after,
    account_kind, account_provider, account_number, account_holder
  )
  select
    slip_id, close_pay_line.brand_id, close_pay_line.worker_id, close_pay_line.pays_on,
    private.next_document_number(close_pay_line.brand_id, 'payment_slip'),
    line.sewing_wage, line.additions, line.deductions, line.repayment, line.new_advances,
    line.balance - line.repayment,
    accounts.kind, accounts.provider, accounts.account_number, accounts.account_holder
  from (select) as one
  left join public.worker_payment_accounts as accounts
    on accounts.worker_id = close_pay_line.worker_id and accounts.replaced_at is null;

  update public.sewing_cards as cards set wage_payment_id = slip_id
  where cards.id = any (line.item_ids) and cards.wage_payment_id is null;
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
  if marked <> line.sewing_wage + line.additions - line.deductions + line.new_advances then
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

create function public.close_payroll(brand_id uuid, pays_on date, worker_ids uuid[] default null) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  due_worker_id uuid;
  closed integer := 0;
begin
  perform private.require_brand(close_payroll.brand_id, '{sewing}');
  perform private.require_payday(close_payroll.pays_on);

  for due_worker_id in
    select lines.worker_id
    from private.open_pay_lines(close_payroll.brand_id, close_payroll.pays_on) as lines
    where close_payroll.worker_ids is null or lines.worker_id = any (close_payroll.worker_ids)
    order by lines.worker_id
  loop
    if private.close_pay_line(close_payroll.brand_id, due_worker_id, close_payroll.pays_on) then
      closed := closed + 1;
    end if;
  end loop;

  if closed = 0 then
    raise exception 'There is nothing to pay' using errcode = 'WP010';
  end if;
  return closed;
end
$$;

create function private.lock_wage_payment(wage_payment_id uuid) returns public.wage_payments
language plpgsql set search_path = ''
as $$
declare
  slip public.wage_payments;
begin
  select * into slip from public.wage_payments as slips
  where slips.id = lock_wage_payment.wage_payment_id for update;
  perform private.require_brand(slip.brand_id, '{sewing,finance}');
  if slip.voided_at is not null then
    raise exception 'This slip was already voided' using errcode = 'WP005';
  end if;
  return slip;
end
$$;

create function public.pay_wages(wage_payment_ids uuid[], cash_account_id uuid, paid_on date) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  slip public.wage_payments;
  slip_id uuid;
begin
  perform private.require_past(pay_wages.paid_on);
  for slip_id in select distinct ids.id from unnest(pay_wages.wage_payment_ids) as ids (id) order by ids.id
  loop
    slip := private.lock_wage_payment(slip_id);
    if slip.paid_on is not null then
      raise exception 'This slip was already paid' using errcode = 'WP011';
    end if;
    if slip.transfer_amount > 0 then
      perform private.move_cash(
        slip.brand_id, pay_wages.cash_account_id, -slip.transfer_amount, pay_wages.paid_on,
        slip.document_number, 'wage_payment', slip.id
      );
    end if;
    update public.wage_payments as current_slip set
      paid_on = pay_wages.paid_on,
      paid_at = now(),
      paid_by = private.current_staff_id(),
      cash_account_id = case when slip.transfer_amount > 0 then pay_wages.cash_account_id end
    where current_slip.id = slip.id;
  end loop;
end
$$;

create function public.undo_wage_paid(wage_payment_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  slip public.wage_payments := private.lock_wage_payment(undo_wage_paid.wage_payment_id);
begin
  if slip.paid_on is null then
    raise exception 'This slip is not paid yet' using errcode = 'WP012';
  end if;
  perform private.require_reason(undo_wage_paid.reason);
  perform private.reverse_cash('wage_payment', slip.id);
  update public.wage_payments as current_slip set
    paid_on = null, paid_at = null, paid_by = null, cash_account_id = null
  where current_slip.id = slip.id;
end
$$;

create function public.void_wage_payment(wage_payment_id uuid, reason text) returns void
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
  update public.pay_adjustments as adjustments set wage_payment_id = null
  where adjustments.wage_payment_id = slip.id;
  update public.deduction_proposals as proposals set wage_payment_id = null
  where proposals.wage_payment_id = slip.id;
  update public.wage_payments as current_slip set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_slip.id = slip.id;
  if slip.repayment > 0 then
    insert into public.planned_repayments (brand_id, worker_id, pays_on, amount)
    values (slip.brand_id, slip.worker_id, slip.pays_on, slip.repayment)
    on conflict on constraint planned_repayments_worker_id_pays_on_key do nothing;
  end if;
  perform private.refresh_card_wages(slip.brand_id);
end
$$;

create function public.list_payroll(
  brand_id uuid,
  pays_on date,
  search text default '',
  only_statuses public.pay_line_status[] default '{}',
  only_worker_id uuid default null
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
      cards.card_count, cards.pieces,
      slips.sewing_wage, slips.additions, slips.deductions, 0::bigint as waiting_deductions,
      slips.new_advances, slips.repayment, slips.balance_after, slips.transfer_amount,
      slips.account_provider, slips.account_number, slips.account_holder, slips.paid_on
    from public.wage_payments as slips
    cross join lateral (
      select count(*)::integer as card_count, coalesce(sum(items.quantity), 0)::integer as pieces
      from private.pay_items as items
      where items.wage_payment_id = slips.id and items.kind = 'card'
    ) as cards
    where slips.brand_id = list_payroll.brand_id and slips.pays_on = list_payroll.pays_on
    union all
    select
      open_lines.worker_id, open_lines.worker_id, null, null, 'open',
      open_lines.card_count, open_lines.pieces,
      open_lines.sewing_wage, open_lines.additions, open_lines.deductions, open_lines.waiting_deductions,
      open_lines.new_advances, open_lines.repayment, open_lines.balance - open_lines.repayment,
      open_lines.sewing_wage + open_lines.additions - open_lines.deductions
        - open_lines.repayment + open_lines.new_advances,
      accounts.provider, accounts.account_number, accounts.account_holder, null
    from private.open_pay_lines(list_payroll.brand_id, list_payroll.pays_on) as open_lines
    left join public.worker_payment_accounts as accounts
      on accounts.worker_id = open_lines.worker_id and accounts.replaced_at is null
  )
  select
    lines.line_id, lines.worker_id, workers.code, workers.name, lines.wage_payment_id, lines.document_number,
    lines.status, lines.card_count, lines.pieces, lines.sewing_wage, lines.additions, lines.deductions,
    lines.waiting_deductions, lines.new_advances, lines.repayment, lines.balance_after, lines.transfer_amount,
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
  order by lower(workers.name), workers.id, lines.document_number nulls first;
end
$$;

create function public.get_wage_payment(wage_payment_id uuid) returns table (
  id uuid,
  brand_id uuid,
  worker_id uuid,
  worker_code text,
  worker_name text,
  pays_on date,
  document_number text,
  sewing_wage bigint,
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
    slips.sewing_wage, slips.additions, slips.deductions, slips.repayment, slips.new_advances,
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

create function public.list_pay_items(
  brand_id uuid,
  worker_id uuid,
  pays_on date,
  wage_payment_id uuid default null
) returns table (
  kind public.pay_item_kind,
  id uuid,
  day date,
  title text,
  detail text,
  quantity integer,
  unit_wage bigint,
  amount bigint,
  fits boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_pay_items.brand_id, '{sewing,finance}');

  return query
  select
    items.kind, items.id, items.day, items.title, items.detail, items.quantity, items.unit_wage, items.amount,
    items.fits
  from (
    select
      kept.kind, kept.id, kept.day, kept.title, kept.detail, kept.quantity, kept.unit_wage, kept.amount,
      true as fits, kept.recorded_at
    from private.pay_items as kept
    where kept.brand_id = list_pay_items.brand_id
      and kept.wage_payment_id = list_pay_items.wage_payment_id
    union all
    select
      due.kind, due.id, due.day, due.title, due.detail, due.quantity, due.unit_wage, due.amount,
      due.fits, due.recorded_at
    from private.due_items(list_pay_items.brand_id, list_pay_items.pays_on) as due
    where list_pay_items.wage_payment_id is null and due.worker_id = list_pay_items.worker_id
  ) as items
  order by items.kind, items.day, items.recorded_at, items.title, items.amount, items.id;
end
$$;

create function public.list_cash_advances(
  brand_id uuid,
  search text default '',
  only_statuses public.cash_advance_status[] default '{}',
  sort public.cash_advance_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  worker_id uuid,
  worker_code text,
  worker_name text,
  balance bigint,
  last_moved_on date
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_cash_advances.brand_id, '{sewing,finance}');

  return query
  with sorted as (
    select
      workers.id, workers.code, workers.name, ledger.balance, ledger.last_moved_on,
      case list_cash_advances.sort
        when 'newest' then -(ledger.last_moved_on - date '2000-01-01')
        when 'largest' then -ledger.balance
        else 0
      end as number_key,
      lower(workers.name) as text_key
    from (
      select
        movements.worker_id,
        sum(
          case when movements.kind in ('opening', 'advance') then movements.amount else -movements.amount end
        )::bigint as balance,
        max(movements.occurred_on) as last_moved_on
      from public.cash_advance_movements as movements
      where movements.brand_id = list_cash_advances.brand_id and movements.voided_at is null
      group by movements.worker_id
    ) as ledger
    join public.workers on workers.id = ledger.worker_id
  )
  select sorted.id, sorted.code, sorted.name, sorted.balance, sorted.last_moved_on
  from sorted
  where (
      sorted.name ilike private.search_pattern(list_cash_advances.search)
      or sorted.code ilike private.search_pattern(list_cash_advances.search)
    )
    and (
      cardinality(only_statuses) = 0
      or (case when sorted.balance = 0 then 'settled' else 'running' end)::public.cash_advance_status
        = any (only_statuses)
    )
    and (
      after_id is null
      or (sorted.number_key, sorted.text_key, sorted.id) > (
        select last_seen.number_key, last_seen.text_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.text_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.get_cash_advance(brand_id uuid, worker_id uuid) returns table (
  worker_code text,
  worker_name text,
  balance bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(get_cash_advance.brand_id, '{sewing,finance}');
  return query
  select workers.code, workers.name, private.advance_balance(workers.id)
  from public.workers
  where workers.id = get_cash_advance.worker_id and workers.brand_id = get_cash_advance.brand_id;
end
$$;

create function public.list_cash_advance_movements(
  brand_id uuid,
  worker_id uuid,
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
  wage_payment_id uuid,
  slip_number text,
  recorded_by_name text,
  voided_at timestamptz,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_cash_advance_movements.brand_id, '{sewing,finance}');

  return query
  with ledger as (
    select
      movements.*,
      coalesce(sum(
        case when movements.kind in ('opening', 'advance') then movements.amount else -movements.amount end
      ) filter (where movements.voided_at is null)
        over (order by movements.occurred_on, movements.created_at, movements.id), 0)::bigint as balance
    from public.cash_advance_movements as movements
    where movements.brand_id = list_cash_advance_movements.brand_id
      and movements.worker_id = list_cash_advance_movements.worker_id
  )
  select
    ledger.id, ledger.kind, ledger.amount, ledger.balance, ledger.occurred_on, ledger.document_number,
    ledger.note, accounts.name, ledger.wage_payment_id, slips.document_number,
    private.staff_name(ledger.created_by), ledger.voided_at, ledger.void_reason
  from ledger
  left join public.cash_accounts as accounts on accounts.id = ledger.cash_account_id
  left join public.wage_payments as slips on slips.id = ledger.wage_payment_id
  where after_id is null
    or (ledger.occurred_on, ledger.created_at, ledger.id) < (
      select last_seen.occurred_on, last_seen.created_at, last_seen.id
      from ledger as last_seen where last_seen.id = after_id
    )
  order by ledger.occurred_on desc, ledger.created_at desc, ledger.id desc
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_pay_adjustments(
  brand_id uuid,
  search text default '',
  only_directions public.pay_direction[] default '{}',
  only_statuses public.pay_adjustment_status[] default '{}',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  worker_id uuid,
  worker_code text,
  worker_name text,
  direction public.pay_direction,
  amount bigint,
  reason text,
  occurred_on date,
  status public.pay_adjustment_status,
  wage_payment_id uuid,
  slip_number text,
  recorded_by_name text,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_pay_adjustments.brand_id, '{sewing,finance}');

  return query
  with sorted as (
    select
      adjustments.*,
      workers.code as worker_code,
      workers.name as worker_name,
      (case
        when adjustments.voided_at is not null then 'voided'
        when adjustments.wage_payment_id is not null then 'used'
        else 'waiting'
      end)::public.pay_adjustment_status as status
    from public.pay_adjustments as adjustments
    join public.workers on workers.id = adjustments.worker_id
    where adjustments.brand_id = list_pay_adjustments.brand_id
  )
  select
    sorted.id, sorted.worker_id, sorted.worker_code, sorted.worker_name, sorted.direction, sorted.amount,
    sorted.reason, sorted.occurred_on, sorted.status, sorted.wage_payment_id, slips.document_number,
    private.staff_name(sorted.created_by), sorted.void_reason
  from sorted
  left join public.wage_payments as slips on slips.id = sorted.wage_payment_id
  where (
      sorted.worker_name ilike private.search_pattern(list_pay_adjustments.search)
      or sorted.reason ilike private.search_pattern(list_pay_adjustments.search)
    )
    and (cardinality(only_directions) = 0 or sorted.direction = any (only_directions))
    and (cardinality(only_statuses) = 0 or sorted.status = any (only_statuses))
    and (
      after_id is null
      or (sorted.occurred_on, sorted.created_at, sorted.id) < (
        select last_seen.occurred_on, last_seen.created_at, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.occurred_on desc, sorted.created_at desc, sorted.id desc
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.count_late_wages(brand_id uuid) returns integer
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
  ) as late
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
$$;

insert into private.draft_forms (form_name) values ('cash_advance'), ('pay_adjustment');

revoke execute on all functions in schema private from public, anon;
grant execute on function private.count_late_wages(uuid) to authenticated;
grant execute on function
  public.record_cash_advance(uuid, uuid, public.cash_advance_kind, bigint, date, uuid, text, uuid, uuid),
  public.void_cash_advance(uuid, text),
  public.record_pay_adjustment(uuid, uuid, public.pay_direction, bigint, text, date, uuid, uuid),
  public.void_pay_adjustment(uuid, text),
  public.plan_repayment(uuid, uuid, date, bigint),
  public.close_payroll(uuid, date, uuid[]),
  public.pay_wages(uuid[], uuid, date),
  public.undo_wage_paid(uuid, text),
  public.void_wage_payment(uuid, text),
  public.list_payroll(uuid, date, text, public.pay_line_status[], uuid),
  public.get_wage_payment(uuid),
  public.list_pay_items(uuid, uuid, date, uuid),
  public.list_cash_advances(uuid, text, public.cash_advance_status[], public.cash_advance_sort, uuid, integer),
  public.get_cash_advance(uuid, uuid),
  public.list_cash_advance_movements(uuid, uuid, uuid, integer),
  public.list_pay_adjustments(uuid, text, public.pay_direction[], public.pay_adjustment_status[], uuid, integer)
to authenticated;
