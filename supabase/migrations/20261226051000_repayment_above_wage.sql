alter table public.wage_payments
  drop constraint wage_payments_transfer_amount_check,
  add constraint wage_payments_transfer_amount_check check (transfer_amount + repayment >= 0);

alter table public.planned_repayments add column exceeds_wage boolean not null default false;
insert into private.secret_columns (table_name, column_name, permission) values
  ('planned_repayments', 'exceeds_wage', 'view_salary');

create or replace function private.open_pay_lines(brand_id uuid, pays_on date) returns table (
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
      case when planned.exceeds_wage then null else lines.sewing_wage + lines.additions - lines.deductions end
    ),
    lines.item_ids
  from lines
  left join public.planned_repayments as planned
    on planned.worker_id = lines.worker_id and planned.pays_on = open_pay_lines.pays_on
  where lines.sewing_wage + lines.additions + lines.new_advances > 0
$$;

drop function public.plan_repayment(uuid, uuid, date, bigint);

create function public.plan_repayment(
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
  select lines.sewing_wage + lines.additions - lines.deductions into net_wage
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

create or replace function public.pay_wages(wage_payment_ids uuid[], cash_account_id uuid, paid_on date) returns void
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
    if slip.transfer_amount <> 0 then
      perform private.move_cash(
        slip.brand_id, pay_wages.cash_account_id, -slip.transfer_amount, pay_wages.paid_on,
        slip.document_number, 'wage_payment', slip.id
      );
    end if;
    update public.wage_payments as current_slip set
      paid_on = pay_wages.paid_on,
      paid_at = now(),
      paid_by = private.current_staff_id(),
      cash_account_id = case when slip.transfer_amount <> 0 then pay_wages.cash_account_id end
    where current_slip.id = slip.id;
  end loop;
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
      slip.repayment > slip.sewing_wage + slip.additions - slip.deductions
    )
    on conflict on constraint planned_repayments_worker_id_pays_on_key do nothing;
  end if;
  perform private.refresh_card_wages(slip.brand_id);
end
$$;

grant execute on function public.plan_repayment(uuid, uuid, date, bigint, boolean) to authenticated;
