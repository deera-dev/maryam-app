insert into private.draft_forms (form_name, roles) values ('sewing_hand_in', '{sewing}');

create index sewing_cards_brand_id_number_end_idx
on public.sewing_cards (brand_id, reverse(number) text_pattern_ops);

create function private.hand_in_card(
  card public.sewing_cards,
  worker_id uuid,
  sewing_workshop_id uuid,
  handed_in_on date,
  is_incomplete boolean,
  incomplete_note text
) returns public.sewing_cards
language plpgsql set search_path = ''
as $$
declare
  handed_in public.sewing_cards;
begin
  if card.handed_in_on is not null then
    raise exception 'This card was already handed in' using errcode = 'KJ009';
  end if;
  if num_nonnulls(hand_in_card.worker_id, hand_in_card.sewing_workshop_id) <> 1 then
    raise exception 'A card that came back needs its sewer' using errcode = 'KJ008';
  end if;
  if hand_in_card.handed_in_on is null
    or hand_in_card.handed_in_on < card.taken_on
    or hand_in_card.handed_in_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A card comes back between the day it was taken and today' using errcode = 'KJ010';
  end if;
  if card.worker_id is distinct from hand_in_card.worker_id
    or card.sewing_workshop_id is distinct from hand_in_card.sewing_workshop_id then
    perform private.require_sewer(card.brand_id, hand_in_card.worker_id, hand_in_card.sewing_workshop_id);
  end if;

  update public.sewing_cards as current_card set
    worker_id = hand_in_card.worker_id,
    sewing_workshop_id = hand_in_card.sewing_workshop_id,
    wage_rate = private.require_sewing_wage(card.product_model_id, hand_in_card.sewing_workshop_id, card.taken_on),
    handed_in_on = hand_in_card.handed_in_on,
    handed_in_at = now(),
    handed_in_by = private.current_staff_id(),
    is_incomplete = coalesce(hand_in_card.is_incomplete, false),
    incomplete_note = case when hand_in_card.is_incomplete then private.clean_text(hand_in_card.incomplete_note) end
  where current_card.id = card.id
  returning * into handed_in;
  return handed_in;
end
$$;

create or replace function public.hand_in_sewing_card(
  sewing_card_id uuid,
  worker_id uuid,
  sewing_workshop_id uuid,
  handed_in_on date,
  is_incomplete boolean default false,
  incomplete_note text default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.hand_in_card(
    private.lock_sewing_card(hand_in_sewing_card.sewing_card_id),
    hand_in_sewing_card.worker_id,
    hand_in_sewing_card.sewing_workshop_id,
    hand_in_sewing_card.handed_in_on,
    hand_in_sewing_card.is_incomplete,
    hand_in_sewing_card.incomplete_note
  );
end
$$;

create function private.inspect_card(
  card public.sewing_cards,
  inspected_on date,
  items jsonb,
  note text
) returns void
language plpgsql set search_path = ''
as $$
declare
  added public.inspections;
  faults integer;
begin
  if card.handed_in_on is null then
    raise exception 'This card was not handed in yet' using errcode = 'KJ012';
  end if;
  if inspect_card.inspected_on is null
    or inspect_card.inspected_on < greatest(card.handed_in_on, (
      select max(earlier.inspected_on) from public.inspections as earlier
      where earlier.sewing_card_id = card.id and earlier.voided_at is null
    ))
    or inspect_card.inspected_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A card is inspected between the hand-in and today' using errcode = 'IN001';
  end if;
  if coalesce(jsonb_array_length(inspect_card.items), 0) = 0 then
    raise exception 'An inspection needs pieces' using errcode = 'IN002';
  end if;

  insert into public.inspections (brand_id, sewing_card_id, round, inspected_on, note)
  values (
    card.brand_id,
    card.id,
    (select count(*) + 1 from public.inspections as earlier
      where earlier.sewing_card_id = card.id and earlier.voided_at is null),
    inspect_card.inspected_on,
    private.clean_text(inspect_card.note)
  )
  returning * into added;

  if exists (
    select from jsonb_to_recordset(inspect_card.items) as entered (sewing_card_item_id uuid, quantity integer)
    left join private.inspected_items as checked
      on checked.sewing_card_item_id = entered.sewing_card_item_id and checked.sewing_card_id = card.id
    group by entered.sewing_card_item_id, checked.remaining
    having checked.remaining is null or sum(entered.quantity) > checked.remaining
  ) then
    raise exception 'More pieces than this card has left to inspect' using errcode = 'IN003';
  end if;

  insert into public.inspection_items (
    brand_id, inspection_id, sewing_card_item_id, outcome, reject_reason_id, quantity
  )
  select
    card.brand_id, added.id, entered.sewing_card_item_id, entered.outcome, entered.reject_reason_id, sum(entered.quantity)
  from jsonb_to_recordset(inspect_card.items) as entered (
    sewing_card_item_id uuid, outcome public.inspection_outcome, reject_reason_id uuid, quantity integer
  )
  group by entered.sewing_card_item_id, entered.outcome, entered.reject_reason_id;

  select sum(rejected.quantity)::integer into faults
  from public.inspection_items as rejected
  join public.reject_reasons as reasons on reasons.id = rejected.reject_reason_id
  where rejected.inspection_id = added.id and rejected.outcome = 'rejected' and reasons.is_sewing_fault;

  if faults > 0 and card.worker_id is not null then
    insert into public.deduction_proposals (brand_id, inspection_id, worker_id, quantity, amount)
    values (card.brand_id, added.id, card.worker_id, faults, faults * card.wage_rate);
  end if;
end
$$;

create or replace function public.record_inspection(
  sewing_card_id uuid,
  inspected_on date,
  items jsonb,
  note text default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.inspect_card(
    private.lock_sewing_card(record_inspection.sewing_card_id),
    record_inspection.inspected_on,
    record_inspection.items,
    record_inspection.note
  );
end
$$;

create function private.fill_with_passed(sewing_card_id uuid, faults jsonb) returns jsonb
language sql stable set search_path = ''
as $$
  select fill_with_passed.faults || coalesce(jsonb_agg(jsonb_build_object(
    'sewing_card_item_id', good.sewing_card_item_id, 'outcome', 'passed', 'quantity', good.quantity
  )), '[]')
  from (
    select checked.sewing_card_item_id, checked.remaining - coalesce(sum(fault.quantity), 0) as quantity
    from private.inspected_items as checked
    left join jsonb_to_recordset(fill_with_passed.faults) as fault (sewing_card_item_id uuid, quantity integer)
      on fault.sewing_card_item_id = checked.sewing_card_item_id
    where checked.sewing_card_id = fill_with_passed.sewing_card_id
    group by checked.sewing_card_item_id, checked.remaining
  ) as good
  where good.quantity > 0
$$;

create function private.waits_for_inspection(card public.sewing_cards) returns boolean
language sql stable set search_path = ''
as $$
  select (card).handed_in_on is not null and not (card).is_past and exists (
    select from private.inspected_items as checked
    where checked.sewing_card_id = (card).id and checked.remaining > 0
  )
$$;

create function public.record_hand_ins(
  brand_id uuid,
  handed_in_on date,
  cards jsonb,
  worker_id uuid default null,
  sewing_workshop_id uuid default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  entered record;
  card public.sewing_cards;
  card_number text;
  failure text;
begin
  perform private.require_brand(record_hand_ins.brand_id, '{sewing}');
  if coalesce(jsonb_array_length(record_hand_ins.cards), 0) not between 1 and 200 then
    raise exception 'Between 1 and 200 cards are saved at once' using errcode = 'HI001';
  end if;

  perform from public.sewing_cards as wanted
  where wanted.brand_id = record_hand_ins.brand_id
    and wanted.id in (
      select listed.sewing_card_id from jsonb_to_recordset(record_hand_ins.cards) as listed (sewing_card_id uuid)
    )
  order by wanted.id
  for update;

  for entered in
    select listed.*, wanted.number, count(*) over (partition by listed.sewing_card_id) as times
    from jsonb_array_elements(record_hand_ins.cards) with ordinality as item (value, place)
    cross join jsonb_to_record(item.value) as listed (
      sewing_card_id uuid, is_incomplete boolean, incomplete_note text, faults jsonb
    )
    left join public.sewing_cards as wanted
      on wanted.id = listed.sewing_card_id and wanted.brand_id = record_hand_ins.brand_id
    order by item.place
  loop
    card_number := entered.number;
    if card_number is null then
      raise exception 'This card belongs to another brand' using errcode = '42501';
    end if;
    if entered.times > 1 then
      raise exception 'This card is listed twice' using errcode = 'HI002';
    end if;

    card := private.lock_sewing_card(entered.sewing_card_id);
    if card.handed_in_on is null then
      card := private.hand_in_card(
        card,
        case when num_nonnulls(card.worker_id, card.sewing_workshop_id) = 0
          then record_hand_ins.worker_id else card.worker_id end,
        case when num_nonnulls(card.worker_id, card.sewing_workshop_id) = 0
          then record_hand_ins.sewing_workshop_id else card.sewing_workshop_id end,
        record_hand_ins.handed_in_on,
        entered.is_incomplete,
        entered.incomplete_note
      );
    elsif entered.faults is null or not private.waits_for_inspection(card) then
      raise exception 'This card was already handed in' using errcode = 'KJ009';
    end if;
    if entered.faults is not null then
      perform private.inspect_card(
        card, record_hand_ins.handed_in_on, private.fill_with_passed(card.id, entered.faults), null
      );
    end if;
  end loop;
  card_number := null;

  perform private.finish_draft(record_hand_ins.draft_id, record_hand_ins.editing_key);
exception when others then
  if card_number is null then
    raise;
  end if;
  get stacked diagnostics failure = message_text;
  raise exception using errcode = sqlstate, message = failure, detail = card_number;
end
$$;

create function public.find_cards_to_hand_in(brand_id uuid, number_end text) returns table (
  id uuid,
  number text,
  model_code text,
  size_name text,
  maker_code text,
  maker_name text,
  status public.sewing_card_status,
  is_handed_in boolean,
  is_open boolean,
  remaining integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(find_cards_to_hand_in.brand_id, '{sewing}');
  if find_cards_to_hand_in.number_end !~ '^[0-9-]{1,30}$' then
    return;
  end if;

  return query
  with ending as materialized (
    select
      kept.id,
      kept.voided_at is null and (kept.handed_in_on is null or private.waits_for_inspection(kept)) as is_open
    from public.sewing_cards as kept
    where kept.brand_id = find_cards_to_hand_in.brand_id
      and reverse(kept.number) like reverse(find_cards_to_hand_in.number_end) || '%'
  )
  select
    cards.id,
    cards.number,
    cards.model_code,
    cards.size_name,
    cards.maker_code,
    cards.maker_name,
    cards.status,
    cards.handed_in_on is not null,
    ending.is_open,
    (
      select sum(checked.remaining)::integer from private.inspected_items as checked
      where checked.sewing_card_id = cards.id
    )
  from ending
  join private.sewing_card_details as cards on cards.id = ending.id
  order by ending.is_open desc, length(cards.number), cards.number desc
  limit 20;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.record_hand_ins(uuid, date, jsonb, uuid, uuid, uuid, uuid),
  public.find_cards_to_hand_in(uuid, text)
to authenticated;
