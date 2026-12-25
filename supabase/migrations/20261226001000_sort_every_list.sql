create type public.quantity_sort as enum ('newest', 'oldest', 'code', 'quantity');
create type public.amount_sort as enum ('newest', 'oldest', 'name', 'amount');
create type public.payroll_sort as enum ('name', 'code', 'transfer', 'pieces');

drop function public.list_stock_movements(uuid, text, uuid[], public.stock_source[], date, date, uuid, uuid, integer);
drop function public.list_opening_stock(uuid, text, uuid[], public.transaction_status[], date, date, uuid, integer);
drop function public.list_delivery_notes(uuid, text, uuid[], uuid[], public.delivery_status[], date, date, uuid, integer);
drop function public.list_models_to_sew(uuid, text, boolean, uuid, integer);
drop function public.list_cards_to_inspect(uuid, uuid, integer);
drop function public.list_deductions(uuid, public.deduction_decision[], uuid, integer);
drop function public.list_pay_adjustments(uuid, text, public.pay_direction[], public.pay_adjustment_status[], uuid, integer);
drop function public.list_cash_advance_movements(uuid, uuid, uuid, integer);
drop function public.list_payroll(uuid, date, text, public.pay_line_status[], uuid);

create function public.list_stock_movements(
  brand_id uuid,
  search text default '',
  only_location_ids uuid[] default '{}',
  only_sources public.stock_source[] default '{}',
  moved_from date default null,
  moved_until date default null,
  only_product_model_id uuid default null,
  sort public.quantity_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  product_model_id uuid,
  model_code text,
  period_label text,
  location_name text,
  source_type public.stock_source,
  source_id uuid,
  document_number text,
  is_reversal boolean,
  quantity integer,
  moved_at timestamptz,
  created_by_name text,
  lines jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_stock_movements.search);
begin
  perform private.require_brand(list_stock_movements.brand_id, '{distribution,cashier,finishing,finance}');

  return query
  with events as (
    select
      array_agg(movements.id order by movements.id) as movement_ids,
      items.product_model_id,
      movements.location_id,
      movements.source_type,
      movements.source_id,
      movements.document_number,
      movements.reversed_movement_id is not null as is_reversal,
      sum(movements.quantity)::integer as quantity,
      movements.created_at,
      movements.created_by
    from public.stock_movements as movements
    join public.product_items as items on items.id = movements.product_item_id
    where movements.brand_id = list_stock_movements.brand_id
      and (cardinality(only_location_ids) = 0 or movements.location_id = any (only_location_ids))
      and (cardinality(only_sources) = 0 or movements.source_type = any (only_sources))
      and (only_product_model_id is null or items.product_model_id = only_product_model_id)
      and (moved_from is null or movements.created_at >= moved_from::timestamp at time zone 'Asia/Jakarta')
      and (moved_until is null or movements.created_at < (moved_until + 1)::timestamp at time zone 'Asia/Jakarta')
    group by
      items.product_model_id, movements.location_id, movements.source_type, movements.source_id,
      movements.document_number, movements.reversed_movement_id is not null, movements.created_at, movements.created_by
  ), shown as (
    select events.*, events.movement_ids[1] as id, models.code
    from events
    join public.product_models as models on models.id = events.product_model_id
    where models.code ilike pattern or events.document_number ilike pattern
  ), sorted as (
    select
      shown.*,
      case when sort = 'code' then lower(shown.code) else '' end as text_key,
      case when sort = 'quantity' then -abs(shown.quantity) else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from shown.created_at) as time_key
    from shown
  )
  select
    sorted.id,
    sorted.product_model_id,
    sorted.code,
    private.period_label(sorted.product_model_id),
    (select locations.name from public.locations where locations.id = sorted.location_id),
    sorted.source_type,
    sorted.source_id,
    sorted.document_number,
    sorted.is_reversal,
    sorted.quantity,
    sorted.created_at,
    private.staff_name(sorted.created_by),
    private.movement_lines(sorted.movement_ids)
  from sorted
  where after_id is null
    or (sorted.text_key, sorted.number_key, sorted.time_key, sorted.id) > (
      select last_seen.text_key, last_seen.number_key, last_seen.time_key, last_seen.id
      from sorted as last_seen where last_seen.id = after_id
    )
  order by sorted.text_key, sorted.number_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_opening_stock(
  brand_id uuid,
  search text default '',
  only_location_ids uuid[] default '{}',
  only_statuses public.transaction_status[] default '{}',
  recorded_from date default null,
  recorded_until date default null,
  sort public.quantity_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  model_code text,
  period_label text,
  location_name text,
  quantity integer,
  created_at timestamptz,
  created_by_name text,
  status public.transaction_status
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_opening_stock.search);
begin
  perform private.require_brand(list_opening_stock.brand_id, '{distribution,cashier,finishing,finance}');

  return query
  with shown as (
    select
      openings.*,
      models.code,
      (
        select sum(movements.quantity)::integer from public.stock_movements as movements
        where movements.id = any (private.opening_movement_ids(openings.id))
      ) as quantity,
      (case when openings.voided_at is null then 'recorded' else 'voided' end)::public.transaction_status as status
    from public.stock_openings as openings
    join public.product_models as models on models.id = openings.product_model_id
    where openings.brand_id = list_opening_stock.brand_id and models.code ilike pattern
  ), sorted as (
    select
      shown.*,
      case when sort = 'code' then lower(shown.code) else '' end as text_key,
      case when sort = 'quantity' then -shown.quantity else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from shown.created_at) as time_key
    from shown
  )
  select
    sorted.id,
    sorted.code,
    private.period_label(sorted.product_model_id),
    (select locations.name from public.locations where locations.id = sorted.location_id),
    sorted.quantity,
    sorted.created_at,
    private.staff_name(sorted.created_by),
    sorted.status
  from sorted
  where (cardinality(only_location_ids) = 0 or sorted.location_id = any (only_location_ids))
    and case
      when cardinality(only_statuses) = 0 then sorted.status = 'recorded'
      else sorted.status = any (only_statuses)
    end
    and (recorded_from is null or sorted.created_at >= recorded_from::timestamp at time zone 'Asia/Jakarta')
    and (recorded_until is null or sorted.created_at < (recorded_until + 1)::timestamp at time zone 'Asia/Jakarta')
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

create function public.list_delivery_notes(
  brand_id uuid,
  search text default '',
  only_from_ids uuid[] default '{}',
  only_to_ids uuid[] default '{}',
  only_statuses public.delivery_status[] default '{}',
  sent_from date default null,
  sent_until date default null,
  sort public.quantity_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  from_name text,
  to_name text,
  status public.delivery_status,
  quantity integer,
  created_at timestamptz,
  created_by_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_delivery_notes.search);
begin
  perform private.require_brand(list_delivery_notes.brand_id, '{distribution,cashier,finishing,finance}');

  return query
  with shown as (
    select
      notes.*,
      private.delivery_status(notes) as status,
      (
        select sum(items.sent_quantity)::integer from public.delivery_note_items as items
        where items.delivery_note_id = notes.id
      ) as quantity
    from public.delivery_notes as notes
    where notes.brand_id = list_delivery_notes.brand_id
      and (cardinality(only_from_ids) = 0 or notes.from_location_id = any (only_from_ids))
      and (cardinality(only_to_ids) = 0 or notes.to_location_id = any (only_to_ids))
      and (sent_from is null or notes.created_at >= sent_from::timestamp at time zone 'Asia/Jakarta')
      and (sent_until is null or notes.created_at < (sent_until + 1)::timestamp at time zone 'Asia/Jakarta')
      and (
        notes.document_number ilike pattern
        or exists (
          select from public.delivery_note_items as lines
          join public.product_items as items on items.id = lines.product_item_id
          join public.product_models as models on models.id = items.product_model_id
          where lines.delivery_note_id = notes.id and models.code ilike pattern
        )
      )
  ), sorted as (
    select
      shown.*,
      case when sort = 'code' then lower(shown.document_number) else '' end as text_key,
      case when sort = 'quantity' then -shown.quantity else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from shown.created_at) as time_key
    from shown
  )
  select
    sorted.id,
    sorted.document_number,
    (select locations.name from public.locations where locations.id = sorted.from_location_id),
    (select locations.name from public.locations where locations.id = sorted.to_location_id),
    sorted.status,
    sorted.quantity,
    sorted.created_at,
    private.staff_name(sorted.created_by)
  from sorted
  where case
      when cardinality(only_statuses) = 0 then sorted.status <> 'voided'
      else sorted.status = any (only_statuses)
    end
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

create function public.list_models_to_sew(
  brand_id uuid,
  search text default '',
  only_uncarded boolean default false,
  sort public.quantity_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  cut_on date,
  pieces integer,
  uncarded integer,
  at_sewers integer,
  handed_in integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_models_to_sew.brand_id, '{sewing,finance}');

  return query
  with sorted as (
    select
      models.id,
      models.code,
      models.cut_on,
      cut.pieces,
      cut.uncarded,
      coalesce(carded.at_sewers, 0) as at_sewers,
      coalesce(carded.handed_in, 0) as handed_in,
      case when sort = 'code' then lower(models.code) else '' end as text_key,
      case when sort = 'quantity' then -cut.uncarded else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from models.cut_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from models.created_at) as time_key
    from public.product_models as models
    cross join lateral (
      select sum(results.quantity)::integer as pieces, sum(results.remaining)::integer as uncarded
      from private.uncarded_results as results
      where results.product_model_id = models.id
    ) as cut
    cross join lateral (
      select
        sum(cards.quantity) filter (where cards.handed_in_on is null)::integer as at_sewers,
        sum(cards.quantity) filter (where cards.handed_in_on is not null)::integer as handed_in
      from private.sewing_card_details as cards
      where cards.product_model_id = models.id and cards.voided_at is null
    ) as carded
    where models.brand_id = list_models_to_sew.brand_id
      and models.voided_at is null
      and models.archived_at is null
  )
  select
    sorted.id, sorted.code, sorted.cut_on, sorted.pieces, sorted.uncarded, sorted.at_sewers, sorted.handed_in
  from sorted
  where sorted.code ilike private.search_pattern(list_models_to_sew.search)
    and (not only_uncarded or sorted.uncarded > 0)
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

create function public.list_cards_to_inspect(
  brand_id uuid,
  search text default '',
  only_in_repair boolean default null,
  handed_in_from date default null,
  handed_in_until date default null,
  sort public.quantity_sort default 'oldest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  number text,
  model_code text,
  size_name text,
  maker_code text,
  maker_name text,
  handed_in_on date,
  remaining integer,
  is_in_repair boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_cards_to_inspect.search);
begin
  perform private.require_brand(list_cards_to_inspect.brand_id, '{sewing}');

  return query
  with sorted as (
    select
      cards.id,
      cards.number,
      cards.model_code,
      cards.size_name,
      cards.maker_code,
      cards.maker_name,
      cards.handed_in_on,
      checked.remaining,
      private.is_inspected(cards.id) as is_in_repair,
      case when sort = 'code' then lower(cards.model_code) else '' end as text_key,
      case when sort = 'quantity' then -checked.remaining else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from cards.handed_in_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from cards.handed_in_at) as time_key
    from private.sewing_card_details as cards
    cross join lateral (
      select sum(items.remaining)::integer as remaining
      from private.inspected_items as items
      where items.sewing_card_id = cards.id
    ) as checked
    where cards.brand_id = list_cards_to_inspect.brand_id
      and cards.voided_at is null
      and cards.handed_in_on is not null
      and not exists (select from public.sewing_cards as past where past.id = cards.id and past.is_past)
      and checked.remaining > 0
  )
  select
    sorted.id, sorted.number, sorted.model_code, sorted.size_name, sorted.maker_code, sorted.maker_name,
    sorted.handed_in_on, sorted.remaining, sorted.is_in_repair
  from sorted
  where concat_ws(' ', sorted.number, sorted.model_code, sorted.maker_code, sorted.maker_name) ilike pattern
    and (only_in_repair is null or sorted.is_in_repair = only_in_repair)
    and (handed_in_from is null or sorted.handed_in_on >= handed_in_from)
    and (handed_in_until is null or sorted.handed_in_on <= handed_in_until)
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.number, sorted.id) > (
        select
          last_seen.text_key, last_seen.number_key, last_seen.day_key, last_seen.time_key, last_seen.number,
          last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.number, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_deductions(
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
      (
        select string_agg(distinct reasons.name, ', ')
        from public.inspection_items as lines
        join public.reject_reasons as reasons on reasons.id = lines.reject_reason_id
        where lines.inspection_id = inspections.id and lines.outcome = 'rejected' and reasons.is_sewing_fault
      ) as reasons,
      inspections.inspected_on,
      proposals.quantity,
      proposals.amount,
      proposals.decision,
      proposals.decided_by,
      proposals.note,
      case when sort = 'name' then lower(workers.name) else '' end as text_key,
      case when sort = 'amount' then -proposals.amount else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from proposals.created_at) as time_key
    from public.deduction_proposals as proposals
    join public.inspections on inspections.id = proposals.inspection_id
    join private.sewing_card_details as cards on cards.id = inspections.sewing_card_id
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

create function public.list_pay_adjustments(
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
      end)::public.pay_adjustment_status as status,
      case when sort = 'name' then lower(workers.name) else '' end as text_key,
      case when sort = 'amount' then -adjustments.amount else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from adjustments.occurred_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from adjustments.created_at) as time_key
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
      sorted.worker_code ilike private.search_pattern(list_pay_adjustments.search)
      or sorted.worker_name ilike private.search_pattern(list_pay_adjustments.search)
      or sorted.reason ilike private.search_pattern(list_pay_adjustments.search)
    )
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

create function public.list_cash_advance_movements(
  brand_id uuid,
  worker_id uuid,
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
    left join public.wage_payments as slips on slips.id = ledger.wage_payment_id
  )
  select
    sorted.id, sorted.kind, sorted.amount, sorted.balance, sorted.occurred_on, sorted.document_number,
    sorted.note, sorted.cash_account_name, sorted.wage_payment_id, sorted.slip_number,
    private.staff_name(sorted.created_by), sorted.voided_at, sorted.void_reason
  from sorted
  where concat_ws(' ', sorted.document_number, sorted.slip_number, sorted.note, sorted.cash_account_name)
      ilike private.search_pattern(list_cash_advance_movements.search)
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
  order by
    case sort when 'transfer' then -lines.transfer_amount when 'pieces' then -lines.pieces else 0 end,
    lower(case when sort = 'code' then workers.code else workers.name end),
    workers.id,
    lines.document_number nulls first;
end
$$;

grant execute on function
  public.list_stock_movements(
    uuid, text, uuid[], public.stock_source[], date, date, uuid, public.quantity_sort, uuid, integer
  ),
  public.list_opening_stock(
    uuid, text, uuid[], public.transaction_status[], date, date, public.quantity_sort, uuid, integer
  ),
  public.list_delivery_notes(
    uuid, text, uuid[], uuid[], public.delivery_status[], date, date, public.quantity_sort, uuid, integer
  ),
  public.list_models_to_sew(
    uuid, text, boolean, public.quantity_sort, uuid, integer
  ),
  public.list_cards_to_inspect(
    uuid, text, boolean, date, date, public.quantity_sort, uuid, integer
  ),
  public.list_deductions(
    uuid, public.deduction_decision[], text, date, date, public.amount_sort, uuid, integer
  ),
  public.list_pay_adjustments(
    uuid, text, public.pay_direction[], public.pay_adjustment_status[], date, date, public.amount_sort, uuid, integer
  ),
  public.list_cash_advance_movements(
    uuid, uuid, text, public.cash_advance_kind[], date, date, public.amount_sort, uuid, integer
  ),
  public.list_payroll(
    uuid, date, text, public.pay_line_status[], uuid, public.payroll_sort
  )
to authenticated;
