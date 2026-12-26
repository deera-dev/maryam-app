alter type public.sewing_card_sort add value 'size';
create type public.finishing_defect_sort as enum ('newest', 'oldest', 'code', 'color', 'size', 'quantity');

drop function public.list_sewing_cards(uuid, text, uuid, uuid[], uuid[], uuid[], public.sewing_card_status[], date, date, date, date, public.sewing_card_sort, uuid, integer);
create function public.list_sewing_cards(
  brand_id uuid,
  search text default '',
  only_product_model_id uuid default null,
  only_worker_ids uuid[] default '{}',
  only_workshop_ids uuid[] default '{}',
  only_size_ids uuid[] default '{}',
  only_statuses public.sewing_card_status[] default '{}',
  taken_from date default null,
  taken_until date default null,
  handed_in_from date default null,
  handed_in_until date default null,
  sort public.sewing_card_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  number text,
  model_code text,
  size_name text,
  quantity integer,
  colors jsonb,
  taken_on date,
  maker_code text,
  maker_name text,
  status public.sewing_card_status,
  handed_in_on date,
  days_out integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_sewing_cards.search);
begin
  perform private.require_brand(list_sewing_cards.brand_id, '{sewing,finance}');

  return query
  with sorted as (
    select
      cards.*,
      case when sort = 'model' then cards.model_code else '' end as text_key,
      case sort
        when 'last_handed_in' then -extract(epoch from coalesce(cards.handed_in_at, '-infinity'))
        when 'oldest' then extract(epoch from cards.taken_on)
        when 'size' then sizes.sort_order
        else -extract(epoch from cards.taken_on)
      end as number_key,
      case when sort = 'newest' then -1 else 1 end * extract(epoch from cards.created_at) as time_key,
      case when sort = 'newest' then -1 else 1 end * split_part(cards.number, '-', 3)::integer as place_key
    from private.sewing_card_details as cards
    join public.sizes on sizes.id = cards.size_id
    where cards.brand_id = list_sewing_cards.brand_id
  )
  select
    sorted.id,
    sorted.number,
    sorted.model_code,
    sorted.size_name,
    sorted.quantity,
    private.sewing_card_colors(sorted.id),
    sorted.taken_on,
    sorted.maker_code,
    sorted.maker_name,
    sorted.status,
    sorted.handed_in_on,
    case when sorted.status = 'at_sewer' then (now() at time zone 'Asia/Jakarta')::date - sorted.taken_on end
  from sorted
  where (
      sorted.number ilike pattern
      or sorted.model_code ilike pattern
      or sorted.maker_code ilike pattern
      or sorted.maker_name ilike pattern
    )
    and (only_product_model_id is null or sorted.product_model_id = only_product_model_id)
    and (
      cardinality(only_worker_ids) + cardinality(only_workshop_ids) = 0
      or sorted.worker_id = any (only_worker_ids)
      or sorted.sewing_workshop_id = any (only_workshop_ids)
    )
    and (cardinality(only_size_ids) = 0 or sorted.size_id = any (only_size_ids))
    and case
      when cardinality(only_statuses) = 0 then sorted.status <> 'voided'
      else sorted.status = any (only_statuses)
    end
    and (taken_from is null or sorted.taken_on >= taken_from)
    and (taken_until is null or sorted.taken_on <= taken_until)
    and (handed_in_from is null or sorted.handed_in_on >= handed_in_from)
    and (handed_in_until is null or sorted.handed_in_on <= handed_in_until)
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.time_key, sorted.place_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.time_key, last_seen.place_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.time_key, sorted.place_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

drop function public.list_finishing_defects(uuid, text, public.finishing_defect_status[], uuid[], uuid, date, date, public.quantity_sort, uuid, integer);
create function public.list_finishing_defects(
  brand_id uuid,
  search text default '',
  only_statuses public.finishing_defect_status[] default '{}',
  only_reason_ids uuid[] default '{}',
  only_size_ids uuid[] default '{}',
  only_model_id uuid default null,
  found_from date default null,
  found_until date default null,
  sort public.finishing_defect_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  product_model_id uuid,
  model_code text,
  color_name text,
  size_name text,
  reason_name text,
  is_sewing_fault boolean,
  quantity integer,
  found_on date,
  returned_on date,
  status public.finishing_defect_status,
  card_number text,
  maker_name text,
  note text,
  recorded_by_name text,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_finishing_defects.search);
begin
  perform private.require_brand(list_finishing_defects.brand_id, '{finishing,sewing,finance}');

  return query
  with sorted as (
    select
      defects.*,
      names.product_model_id,
      names.color_name,
      names.size_name,
      models.code as model_code,
      reasons.name as reason_name,
      reasons.is_sewing_fault,
      cards.number as card_number,
      cards.maker_name,
      (case
        when defects.voided_at is not null then 'voided'
        when defects.outcome = 'rejected' then 'rejected'
        when defects.returned_on is null then 'in_repair'
        else 'returned'
      end)::public.finishing_defect_status as status,
      case sort
        when 'code' then models.code
        when 'color' then lower(names.plain_color_name)
        else ''
      end as text_key,
      case sort
        when 'quantity' then -defects.quantity
        when 'size' then names.size_order
        else 0
      end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from defects.found_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from defects.created_at) as time_key
    from public.finishing_defects as defects
    join private.product_item_names as names on names.id = defects.product_item_id
    join public.product_models as models on models.id = names.product_model_id
    join public.reject_reasons as reasons on reasons.id = defects.reject_reason_id
    left join private.sewing_card_details as cards on cards.id = defects.sewing_card_id
    where defects.brand_id = list_finishing_defects.brand_id
      and (only_model_id is null or names.product_model_id = only_model_id)
      and (cardinality(only_reason_ids) = 0 or defects.reject_reason_id = any (only_reason_ids))
      and (cardinality(only_size_ids) = 0 or names.size_id = any (only_size_ids))
      and (found_from is null or defects.found_on >= found_from)
      and (found_until is null or defects.found_on <= found_until)
  )
  select
    sorted.id, sorted.product_model_id, sorted.model_code, sorted.color_name, sorted.size_name, sorted.reason_name,
    sorted.is_sewing_fault, sorted.quantity, sorted.found_on, sorted.returned_on, sorted.status, sorted.card_number,
    sorted.maker_name, sorted.note, private.staff_name(sorted.created_by), sorted.void_reason
  from sorted
  where concat_ws(
      ' ', sorted.model_code, sorted.color_name, sorted.size_name, sorted.reason_name, sorted.card_number, sorted.maker_name
    ) ilike pattern
    and case
      when cardinality(only_statuses) = 0 then sorted.status <> 'voided'
      else sorted.status = any (only_statuses)
    end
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

drop function public.list_pay_items(uuid, uuid, date, uuid);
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
  fits boolean,
  model_code text,
  size_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_pay_items.brand_id, '{sewing,finance}');

  return query
  select
    items.kind, items.id, items.day, items.title, items.detail, items.quantity, items.unit_wage, items.amount,
    items.fits, coalesce(cards.model_code, models.code), cards.size_name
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
  left join public.deduction_proposals as proposals on items.kind = 'defect' and proposals.id = items.id
  left join private.deduction_sources as sources on sources.deduction_proposal_id = proposals.id
  left join private.sewing_card_details as cards
    on cards.id = case items.kind when 'card' then items.id when 'defect' then sources.sewing_card_id end
  left join public.finishing_work_logs as logs on items.kind = 'finishing' and logs.id = items.id
  left join public.product_models as models on models.id = logs.product_model_id
  order by items.kind, items.day, items.recorded_at, items.title, items.amount, items.id;
end
$$;

revoke execute on function
  public.list_sewing_cards(uuid, text, uuid, uuid[], uuid[], uuid[], public.sewing_card_status[], date, date, date, date, public.sewing_card_sort, uuid, integer),
  public.list_finishing_defects(uuid, text, public.finishing_defect_status[], uuid[], uuid[], uuid, date, date, public.finishing_defect_sort, uuid, integer),
  public.list_pay_items(uuid, uuid, date, uuid)
from public, anon;
grant execute on function
  public.list_sewing_cards(uuid, text, uuid, uuid[], uuid[], uuid[], public.sewing_card_status[], date, date, date, date, public.sewing_card_sort, uuid, integer),
  public.list_finishing_defects(uuid, text, public.finishing_defect_status[], uuid[], uuid[], uuid, date, date, public.finishing_defect_sort, uuid, integer),
  public.list_pay_items(uuid, uuid, date, uuid)
to authenticated;
