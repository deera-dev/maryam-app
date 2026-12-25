alter table public.sewing_cards
  add column pays_on date check (extract(isodow from pays_on) = 6),
  add check (pays_on is null or handed_in_on is not null);

create index sewing_cards_brand_id_pays_on_idx on public.sewing_cards (brand_id, pays_on) where pays_on is not null;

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
    null,
    null
  from public.cash_advance_movements as movements
  where movements.kind = 'advance' and movements.voided_at is null and movements.cash_account_id is null;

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
      coalesce(sum(items.amount) filter (where items.kind in ('card', 'addition'))
        over (partition by items.worker_id), 0) as earned,
      sum(items.amount) filter (where items.kind in ('deduction', 'defect'))
        over (partition by items.worker_id order by items.recorded_at, items.amount, items.id) as deducted
    from private.pay_items as items
    where items.brand_id = due_items.brand_id
      and items.wage_payment_id is null
      and coalesce(items.pays_on = due_items.pays_on, items.day <= due_items.pays_on)
  ) as due
$$;

create or replace function public.list_payroll_days(brand_id uuid, pays_on date) returns table (
  worker_id uuid,
  wage_payment_id uuid,
  level public.wage_level,
  weekday integer,
  pieces integer,
  wage bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_payroll_days.brand_id, '{sewing,finance}');

  return query
  select
    items.worker_id,
    items.wage_payment_id,
    wages.level,
    case extract(isodow from items.day) when 7 then 1 else extract(isodow from items.day) end::integer as weekday,
    sum(items.quantity)::integer,
    sum(items.amount)::bigint
  from private.pay_items as items
  join public.sewing_cards as cards on cards.id = items.id
  join public.product_model_wages as wages on wages.product_model_id = cards.product_model_id
  left join public.wage_payments as slips on slips.id = items.wage_payment_id
  where items.brand_id = list_payroll_days.brand_id
    and items.kind = 'card'
    and (
      slips.pays_on = list_payroll_days.pays_on
      or (
        items.wage_payment_id is null
        and coalesce(items.pays_on = list_payroll_days.pays_on, items.day <= list_payroll_days.pays_on)
      )
    )
  group by items.worker_id, items.wage_payment_id, wages.level, 4;
end
$$;

create or replace function public.undo_sewing_card_hand_in(sewing_card_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  card public.sewing_cards := private.lock_sewing_card(undo_sewing_card_hand_in.sewing_card_id);
begin
  if card.handed_in_on is null then
    raise exception 'This card was not handed in yet' using errcode = 'KJ012';
  end if;
  perform private.require_reason(undo_sewing_card_hand_in.reason);
  update public.sewing_cards as current_card set
    handed_in_on = null,
    handed_in_at = null,
    handed_in_by = null,
    is_incomplete = false,
    incomplete_note = null,
    completed_on = null,
    pays_on = null
  where current_card.id = card.id;
end
$$;

create function public.move_cards_to_payday(brand_id uuid, sewing_card_ids uuid[], pays_on date) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  paid_worker_id uuid;
  card public.sewing_cards;
  found_cards integer := 0;
begin
  perform private.require_brand(move_cards_to_payday.brand_id, '{sewing}');
  perform private.require_payday(move_cards_to_payday.pays_on);

  for paid_worker_id in
    select distinct cards.worker_id from public.sewing_cards as cards
    where cards.id = any (move_cards_to_payday.sewing_card_ids)
      and cards.brand_id = move_cards_to_payday.brand_id
      and cards.worker_id is not null
    order by cards.worker_id
  loop
    perform private.lock_worker(move_cards_to_payday.brand_id, paid_worker_id);
  end loop;

  for card in
    select * from public.sewing_cards as cards
    where cards.id = any (move_cards_to_payday.sewing_card_ids)
      and cards.brand_id = move_cards_to_payday.brand_id
    order by cards.id
    for update
  loop
    if card.handed_in_on is null or card.worker_id is null or card.voided_at is not null then
      raise exception 'This card was not handed in yet' using errcode = 'KJ012';
    end if;
    if card.wage_payment_id is not null then
      raise exception 'This card is already on a wage slip' using errcode = 'KJ014';
    end if;
    found_cards := found_cards + 1;
  end loop;
  if found_cards = 0
    or found_cards <> (select count(distinct ids.id) from unnest(move_cards_to_payday.sewing_card_ids) as ids (id)) then
    raise exception 'These cards belong to another brand' using errcode = '42501';
  end if;

  update public.sewing_cards as cards set pays_on = move_cards_to_payday.pays_on
  where cards.id = any (move_cards_to_payday.sewing_card_ids);
end
$$;

create function public.list_moved_cards(brand_id uuid) returns table (pays_on date, cards integer)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_moved_cards.brand_id, '{sewing,finance}');

  return query
  select items.pays_on, count(*)::integer
  from private.pay_items as items
  where items.brand_id = list_moved_cards.brand_id
    and items.pays_on is not null
    and items.wage_payment_id is null
  group by items.pays_on
  order by items.pays_on;
end
$$;

grant execute on function
  public.move_cards_to_payday(uuid, uuid[], date),
  public.list_moved_cards(uuid)
to authenticated;
