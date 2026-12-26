create view private.doubleco_cards with (security_invoker = true) as
  select
    cards.id,
    cards.brand_id,
    cards.number,
    cards.product_model_id,
    cards.size_id,
    cards.size_name,
    cards.quantity,
    cards.taken_on,
    cards.worker_id,
    cards.sewing_workshop_id,
    cards.maker_code,
    cards.maker_name,
    cards.wage_rate,
    cards.handed_in_on,
    cards.handed_in_at,
    cards.handed_in_by,
    cards.is_incomplete,
    cards.incomplete_note,
    cards.print_count,
    cards.voided_at,
    cards.status = 'incomplete' as is_unfinished,
    case
      when cards.voided_at is not null then 'cancelled'
      when cards.handed_in_on is null then 'taken'
      when kept.wage_payment_id is not null or kept.is_past then 'paid'
      else 'submitted'
    end as step,
    case
      when kept.is_past then 'done'
      when checked.rounds = 0 then 'pending'
      when checked.remaining > 0 then 'in_repair'
      else 'done'
    end as inspection_step
  from private.sewing_card_details as cards
  join public.sewing_cards as kept on kept.id = cards.id
  cross join lateral (
    select
      (
        select count(*) from public.inspections as rounds
        where rounds.sewing_card_id = cards.id and rounds.voided_at is null
      ) as rounds,
      (
        select sum(items.remaining) from private.inspected_items as items
        where items.sewing_card_id = cards.id
      ) as remaining
  ) as checked;

create view private.doubleco_orders with (security_invoker = true) as
  with placed as (
    select
      orders.id, orders.id as work_order_id, models.id as product_model_id, orders.brand_id, orders.fiscal_period_id,
      orders.cutter_id, orders.sequence_number, orders.repeat_number, orders.main_fabric_id, orders.code,
      orders.ordered_on, orders.pattern_code, orders.change_note, orders.note,
      case when models.id is null then orders.photo_path else models.photo_path end as photo_path,
      orders.created_at, orders.voided_at
    from public.work_orders as orders
    left join public.product_models as models on models.work_order_id = orders.id and models.voided_at is null
    union all
    select
      models.id, null, models.id, models.brand_id, models.fiscal_period_id,
      models.cutter_id, models.sequence_number, models.repeat_number, models.main_fabric_id, models.code,
      models.cut_on, null, null, models.note,
      models.photo_path, models.created_at, models.voided_at
    from public.product_models as models
    where models.work_order_id is null
      and exists (select from public.cutting_results as results where results.product_model_id = models.id)
  )
  select
    placed.*,
    coalesce(cut_wages.level, ordered_wages.level) as level,
    coalesce(cut_wages.own_wage, case when cut_wages.id is null then ordered_wages.own_wage end) as own_wage,
    coalesce(cut.pieces, 0)::integer as cut,
    coalesce(sewn.assigned, 0)::integer as assigned,
    coalesce(sewn.submitted, 0)::integer as submitted,
    coalesce(sewn.cards, 0)::integer as cards,
    case
      when placed.voided_at is not null then 'cancelled'
      when coalesce(cut.pieces, 0) = 0 then 'draft'
      when coalesce(sewn.assigned, 0) = 0 then 'cutting'
      when sewn.assigned < cut.pieces or sewn.open_cards > 0 then 'sewing'
      else 'done'
    end as status
  from placed
  left join public.product_model_wages as cut_wages on cut_wages.product_model_id = placed.product_model_id
  left join public.work_order_wages as ordered_wages on ordered_wages.work_order_id = placed.work_order_id
  left join lateral (
    select sum(results.quantity) as pieces from public.cutting_results as results
    where results.product_model_id = placed.product_model_id
  ) as cut on true
  left join lateral (
    select
      sum(cards.quantity) as assigned,
      sum(cards.quantity) filter (where cards.step <> 'taken') as submitted,
      count(*) as cards,
      count(*) filter (
        where cards.step = 'taken' or cards.is_unfinished or cards.inspection_step = 'in_repair'
      ) as open_cards
    from private.doubleco_cards as cards
    where cards.product_model_id = placed.product_model_id and cards.voided_at is null
  ) as sewn on true;

create function private.is_unknown_color(name text) returns boolean
language sql immutable set search_path = ''
as $$ select lower(trim(name)) = 'belum dicatat' $$;

create function private.doubleco_order_sizes(ordered private.doubleco_orders) returns jsonb
language sql stable set search_path = ''
as $$
  with wanted as (
    select chosen.size_id from public.work_order_sizes as chosen where chosen.work_order_id = ordered.work_order_id
    union
    select results.size_id from public.cutting_results as results where results.product_model_id = ordered.product_model_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', sizes.id,
      'name', sizes.name,
      'cut', cut.pieces,
      'assigned', coalesce(sewn.assigned, 0),
      'submitted', coalesce(sewn.submitted, 0),
      'cards', coalesce(sewn.cards, 0)
    )
    order by sizes.sort_order, sizes.name
  ), '[]')
  from wanted
  join public.sizes on sizes.id = wanted.size_id
  left join lateral (
    select sum(results.quantity) as pieces from public.cutting_results as results
    where results.product_model_id = ordered.product_model_id and results.size_id = sizes.id
  ) as cut on true
  left join lateral (
    select
      sum(cards.quantity) as assigned,
      sum(cards.quantity) filter (where cards.handed_in_on is not null) as submitted,
      count(*) as cards
    from private.sewing_card_details as cards
    where cards.product_model_id = ordered.product_model_id and cards.size_id = sizes.id and cards.voided_at is null
  ) as sewn on true
$$;

create function private.show_doubleco_order(ordered private.doubleco_orders) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'id', ordered.id,
    'work_order_id', ordered.work_order_id,
    'product_model_id', ordered.product_model_id,
    'code', ordered.code,
    'ordered_on', ordered.ordered_on,
    'status', ordered.status,
    'level', ordered.level,
    'own_wage', case
      when ordered.brand_id in (select private.brand_ids_with_role('{sewing,finance}')) then ordered.own_wage
    end,
    'fabric_id', fabrics.id,
    'fabric_name', fabrics.name,
    'cutter_id', cutters.id,
    'cutter_name', cutters.name,
    'combinations', (
      select coalesce(jsonb_agg(jsonb_build_object('id', combined.id, 'name', combined.name) order by combined.name), '[]')
      from public.work_order_combinations as chosen
      join public.fabrics as combined on combined.id = chosen.fabric_id
      where chosen.work_order_id = ordered.work_order_id
    ),
    'pattern_code', ordered.pattern_code,
    'change_note', ordered.change_note,
    'note', ordered.note,
    'photo_path', ordered.photo_path,
    'colors', (
      select coalesce(jsonb_agg(distinct colors.name), '[]')
      from public.cutting_results as results
      join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
      join public.colors on colors.id = colorways.color_id
      where results.product_model_id = ordered.product_model_id and results.quantity > 0
        and not private.is_unknown_color(colors.name)
    ),
    'has_fabric', exists (
      select from public.fabric_usages as usages where usages.product_model_id = ordered.product_model_id
    ),
    'cut', ordered.cut,
    'assigned', ordered.assigned,
    'submitted', ordered.submitted,
    'cards', ordered.cards,
    'sizes', private.doubleco_order_sizes(ordered)
  )
  from public.fabrics, public.cutters
  where fabrics.id = ordered.main_fabric_id and cutters.id = ordered.cutter_id
$$;

create function public.get_doubleco_order(order_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  ordered private.doubleco_orders;
begin
  select * into ordered from private.doubleco_orders as orders where orders.id = get_doubleco_order.order_id;
  if ordered.id is null then
    return null;
  end if;
  perform private.require_brand(ordered.brand_id, '{cutting,fabric_warehouse,sewing}');
  return private.show_doubleco_order(ordered);
end
$$;

create function public.list_doubleco_orders(
  brand_id uuid,
  status text default 'active',
  search text default '',
  fabric_id uuid default null,
  cutter_id uuid default null,
  level public.wage_level default null,
  sort text default 'number_desc',
  page integer default 1,
  page_size integer default 20
) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  pattern text := private.search_pattern(regexp_replace(list_doubleco_orders.search, '[^A-Za-z0-9_]', '', 'g'));
  kept_size integer := least(greatest(list_doubleco_orders.page_size, 1), 1000);
  found jsonb;
begin
  perform private.require_brand(list_doubleco_orders.brand_id, '{cutting,fabric_warehouse,sewing}');

  with matching as materialized (
    select orders.*, periods.starts_on
    from private.doubleco_orders as orders
    join public.fiscal_periods as periods on periods.id = orders.fiscal_period_id
    where orders.brand_id = list_doubleco_orders.brand_id
      and regexp_replace(orders.code, '[^A-Za-z0-9_]', '', 'g') ilike pattern
      and (list_doubleco_orders.fabric_id is null or orders.main_fabric_id = list_doubleco_orders.fabric_id)
      and (list_doubleco_orders.cutter_id is null or orders.cutter_id = list_doubleco_orders.cutter_id)
      and (list_doubleco_orders.level is null or orders.level = list_doubleco_orders.level)
  ), chosen as (
    select matching.id, row_number() over (
      order by
        case when list_doubleco_orders.sort = 'ordered_desc' then matching.ordered_on end desc,
        case when list_doubleco_orders.sort = 'ordered_asc' then matching.ordered_on end,
        case when list_doubleco_orders.sort = 'created_desc' then matching.created_at end desc,
        case when list_doubleco_orders.sort in ('number_asc', 'ordered_asc') then matching.starts_on end,
        case when list_doubleco_orders.sort in ('number_asc', 'ordered_asc') then matching.sequence_number end,
        case when list_doubleco_orders.sort in ('number_asc', 'ordered_asc') then matching.repeat_number end,
        matching.starts_on desc, matching.sequence_number desc, matching.repeat_number desc, matching.created_at desc,
        matching.code desc
    ) as place
    from matching
    where case list_doubleco_orders.status
      when 'all' then true
      when 'active' then matching.status not in ('done', 'cancelled')
      else matching.status = list_doubleco_orders.status
    end
  )
  select jsonb_build_object(
    'summary', (
      select jsonb_build_object(
        'active', count(*) filter (where matching.status not in ('done', 'cancelled')),
        'done', count(*) filter (where matching.status = 'done'),
        'cancelled', count(*) filter (where matching.status = 'cancelled'),
        'all', count(*)
      )
      from matching
    ),
    'total', (select count(*) from chosen),
    'orders', (
      select coalesce(jsonb_agg(private.show_doubleco_order(orders) order by chosen.place), '[]')
      from chosen
      join private.doubleco_orders as orders on orders.id = chosen.id
      where chosen.place > (greatest(list_doubleco_orders.page, 1) - 1) * kept_size
        and chosen.place <= greatest(list_doubleco_orders.page, 1) * kept_size
    )
  ) into found;
  return found;
end
$$;

create function private.show_doubleco_card(card private.doubleco_cards) returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'id', card.id,
    'number', card.number,
    'step', card.step,
    'quantity', card.quantity,
    'taken_on', card.taken_on,
    'handed_in_on', card.handed_in_on,
    'handed_in_at', card.handed_in_at,
    'is_incomplete', card.is_incomplete,
    'incomplete_note', card.incomplete_note,
    'is_unfinished', card.is_unfinished,
    'inspection_step', card.inspection_step,
    'level', wages.level,
    'wage_rate', card.wage_rate,
    'print_count', card.print_count,
    'worker_id', card.worker_id,
    'sewing_workshop_id', card.sewing_workshop_id,
    'maker_code', card.maker_code,
    'maker_name', card.maker_name,
    'size_id', card.size_id,
    'size_name', card.size_name,
    'colors', (
      select jsonb_agg(distinct colors.name) filter (where not private.is_unknown_color(colors.name))
      from public.sewing_card_items as items
      join public.cutting_results as results on results.id = items.cutting_result_id
      join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
      join public.colors on colors.id = colorways.color_id
      where items.sewing_card_id = card.id
    ),
    'passed', case when card.inspection_step <> 'pending' then checked.passed end,
    'rejected', case when card.inspection_step <> 'pending' then checked.rejected end,
    'inspection_notes', (
      select coalesce(jsonb_agg(rounds.note order by rounds.round), '[]') from public.inspections as rounds
      where rounds.sewing_card_id = card.id and rounds.voided_at is null and rounds.note is not null
    ),
    'order_id', coalesce(models.work_order_id, models.id),
    'code', models.code,
    'cutter_name', cutters.name,
    'fabric_name', fabrics.name
  )
  from public.product_models as models
  join public.cutters on cutters.id = models.cutter_id
  join public.fabrics on fabrics.id = models.main_fabric_id
  left join public.product_model_wages as wages on wages.product_model_id = models.id
  cross join lateral (
    select sum(items.passed) as passed, sum(items.rejected) as rejected
    from private.inspected_items as items where items.sewing_card_id = card.id
  ) as checked
  where models.id = card.product_model_id
$$;

create function public.list_doubleco_cards(
  brand_id uuid,
  status text default 'all',
  search text default '',
  order_id uuid default null,
  worker_id uuid default null,
  handed_in_on date default null,
  only_to_inspect boolean default false,
  numbers text[] default null,
  page integer default 1,
  page_size integer default 20
) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  pattern text := private.search_pattern(list_doubleco_cards.search);
  code_pattern text := private.search_pattern(regexp_replace(list_doubleco_cards.search, '[^A-Za-z0-9_]', '', 'g'));
  kept_size integer := least(greatest(list_doubleco_cards.page_size, 1), 500);
  found jsonb;
begin
  perform private.require_brand(list_doubleco_cards.brand_id, '{sewing,finance}');

  with matching as materialized (
    select cards.*, cards.step = 'paid' or cards.step = 'submitted' and cards.sewing_workshop_id is not null as is_settled
    from private.doubleco_cards as cards
    join public.product_models as models on models.id = cards.product_model_id
    where cards.brand_id = list_doubleco_cards.brand_id
      and (list_doubleco_cards.numbers is null or cards.number = any (list_doubleco_cards.numbers))
      and (list_doubleco_cards.order_id is null or list_doubleco_cards.order_id in (models.id, models.work_order_id))
      and (list_doubleco_cards.worker_id is null or cards.worker_id = list_doubleco_cards.worker_id)
      and (list_doubleco_cards.handed_in_on is null or cards.handed_in_on = list_doubleco_cards.handed_in_on)
      and (
        not list_doubleco_cards.only_to_inspect
        or cards.step in ('submitted', 'paid') and cards.inspection_step in ('pending', 'in_repair')
      )
      and (
        cards.number ilike pattern
        or cards.maker_name ilike pattern
        or lower(cards.maker_code) = lower(trim(list_doubleco_cards.search))
        or code_pattern <> '%%' and regexp_replace(models.code, '[^A-Za-z0-9_]', '', 'g') ilike code_pattern
      )
  ), sorted as (
    select matching.id, tabs.name as tab, row_number() over (
      partition by tabs.name order by matching.is_unfinished desc, matching.taken_on desc, matching.number desc
    ) as place
    from matching
    cross join lateral (values
      ('all', matching.step <> 'cancelled'),
      ('taken', matching.step = 'taken'),
      ('submitted', matching.step = 'submitted' and not matching.is_settled),
      ('paid', matching.is_settled and not matching.is_unfinished),
      ('unfinished', matching.is_unfinished),
      ('cancelled', matching.step = 'cancelled')
    ) as tabs (name, is_in)
    where tabs.is_in
  )
  select jsonb_build_object(
    'summary', (
      select jsonb_object_agg(tabs.name, (select count(*) from sorted where sorted.tab = tabs.name))
      from unnest('{all,taken,submitted,paid,unfinished,cancelled}'::text[]) as tabs (name)
    ),
    'total', (select count(*) from sorted where sorted.tab = list_doubleco_cards.status),
    'cards', (
      select coalesce(jsonb_agg(private.show_doubleco_card(cards) order by sorted.place), '[]')
      from sorted
      join private.doubleco_cards as cards on cards.id = sorted.id
      where sorted.tab = list_doubleco_cards.status
        and sorted.place > (greatest(list_doubleco_cards.page, 1) - 1) * kept_size
        and sorted.place <= greatest(list_doubleco_cards.page, 1) * kept_size
    )
  ) into found;
  return found;
end
$$;

create function public.get_doubleco_card(brand_id uuid, number text) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  card private.doubleco_cards;
begin
  perform private.require_brand(get_doubleco_card.brand_id, '{sewing,finance}');
  select * into card from private.doubleco_cards as cards
  where cards.brand_id = get_doubleco_card.brand_id and cards.number = get_doubleco_card.number;
  if card.id is null then
    return null;
  end if;
  return private.show_doubleco_card(card)
    || jsonb_build_object('handed_in_by_name', private.staff_name(card.handed_in_by));
end
$$;

create function public.list_doubleco_pay_items(brand_id uuid, pays_on date) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(list_doubleco_pay_items.brand_id, '{sewing,finance}');
  return (
    select coalesce(jsonb_agg(
      jsonb_build_object(
        'line_id', coalesce(items.wage_payment_id, items.worker_id),
        'kind', items.kind,
        'id', items.id,
        'day', items.day,
        'title', items.title,
        'quantity', items.quantity,
        'amount', items.amount,
        'level', wages.level,
        'handed_in_on', cards.handed_in_on,
        'is_incomplete', cards.is_incomplete,
        'code', models.code,
        'size_name', sizes.name
      )
      order by items.title, items.id
    ), '[]')
    from (
      select kept.worker_id, kept.wage_payment_id, kept.kind, kept.id, kept.day, kept.title, kept.quantity, kept.amount
      from private.pay_items as kept
      join public.wage_payments as slips on slips.id = kept.wage_payment_id
      where slips.brand_id = list_doubleco_pay_items.brand_id
        and slips.pays_on = list_doubleco_pay_items.pays_on
        and slips.voided_at is null
      union all
      select due.worker_id, null, due.kind, due.id, due.day, due.title, due.quantity, due.amount
      from private.due_items(list_doubleco_pay_items.brand_id, list_doubleco_pay_items.pays_on) as due
      where due.fits
    ) as items
    left join public.sewing_cards as cards on items.kind = 'card' and cards.id = items.id
    left join public.product_models as models on models.id = cards.product_model_id
    left join public.sizes on sizes.id = cards.size_id
    left join public.product_model_wages as wages on wages.product_model_id = models.id
  );
end
$$;

create function public.list_doubleco_advances(brand_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(list_doubleco_advances.brand_id, '{sewing,finance}');
  return (
    select coalesce(jsonb_agg(jsonb_build_object(
      'worker_id', workers.id,
      'code', workers.code,
      'name', workers.name,
      'is_archived', workers.archived_at is not null,
      'borrowed', coalesce(owed.borrowed, 0),
      'repaid', coalesce(owed.repaid, 0),
      'written_off', coalesce(owed.written_off, 0),
      'balance', private.advance_balance(workers.id)
    )), '[]')
    from public.workers
    left join lateral (
      select
        sum(movements.amount) filter (where movements.kind in ('opening', 'advance')) as borrowed,
        sum(movements.amount) filter (where movements.kind = 'repayment') as repaid,
        sum(movements.amount) filter (where movements.kind = 'write_off') as written_off
      from public.cash_advance_movements as movements
      where movements.worker_id = workers.id and movements.voided_at is null
    ) as owed on true
    where workers.brand_id = list_doubleco_advances.brand_id
  );
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.get_doubleco_order(uuid),
  public.list_doubleco_orders(uuid, text, text, uuid, uuid, public.wage_level, text, integer, integer),
  public.list_doubleco_cards(uuid, text, text, uuid, uuid, date, boolean, text[], integer, integer),
  public.get_doubleco_card(uuid, text),
  public.list_doubleco_pay_items(uuid, date),
  public.list_doubleco_advances(uuid)
to authenticated;
