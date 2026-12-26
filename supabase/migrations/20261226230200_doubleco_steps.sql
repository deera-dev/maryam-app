create function private.loose_name(name text) returns text
language sql immutable set search_path = ''
as $$ select regexp_replace(lower(name), '[^a-z0-9]', '', 'g') $$;

create function private.require_new_name(brand_id uuid, roles public.staff_role[]) returns void
language plpgsql stable set search_path = ''
as $$
begin
  if require_new_name.brand_id not in (select private.brand_ids_with_role(require_new_name.roles)) then
    raise exception 'A name that is not in the list yet needs an admin' using errcode = 'DS001';
  end if;
end
$$;

create function private.find_or_add_size(brand_id uuid, name text) returns uuid
language plpgsql set search_path = ''
as $$
declare
  found_id uuid;
begin
  select sizes.id into found_id from public.sizes
  where sizes.brand_id = find_or_add_size.brand_id and sizes.archived_at is null
    and private.loose_name(sizes.name) = private.loose_name(find_or_add_size.name)
  order by sizes.sort_order limit 1;
  if found_id is null then
    perform private.require_new_name(find_or_add_size.brand_id, '{}');
    found_id := gen_random_uuid();
    perform public.save_size(found_id, find_or_add_size.brand_id, find_or_add_size.name);
  end if;
  return found_id;
end
$$;

create function private.find_or_add_cutter(brand_id uuid, name text) returns uuid
language plpgsql set search_path = ''
as $$
declare
  found_id uuid;
begin
  select cutters.id into found_id from public.cutters
  where cutters.brand_id = find_or_add_cutter.brand_id and cutters.archived_at is null
    and private.loose_name(cutters.name) = private.loose_name(find_or_add_cutter.name)
  order by cutters.created_at limit 1;
  if found_id is null then
    perform private.require_new_name(find_or_add_cutter.brand_id, '{}');
    found_id := gen_random_uuid();
    perform public.save_cutter(
      found_id, find_or_add_cutter.brand_id, find_or_add_cutter.name,
      public.suggest_initials(find_or_add_cutter.brand_id, find_or_add_cutter.name)
    );
  end if;
  return found_id;
end
$$;

create function private.find_or_add_fabric(brand_id uuid, name text, short_code text default null) returns uuid
language plpgsql set search_path = ''
as $$
declare
  found_id uuid;
  type_id uuid;
begin
  select fabrics.id into found_id from public.fabrics
  where fabrics.brand_id = find_or_add_fabric.brand_id and fabrics.archived_at is null
    and private.loose_name(fabrics.name) = private.loose_name(find_or_add_fabric.name)
  order by fabrics.short_code is distinct from upper(trim(find_or_add_fabric.short_code)), fabrics.created_at
  limit 1;
  if found_id is not null then
    return found_id;
  end if;

  perform private.require_new_name(find_or_add_fabric.brand_id, '{fabric_warehouse}');
  select types.id into type_id from public.fabric_types as types
  where types.brand_id = find_or_add_fabric.brand_id and types.archived_at is null
    and private.is_unknown_color(types.name);
  if type_id is null then
    insert into public.fabric_types (brand_id, name) values (find_or_add_fabric.brand_id, 'Belum dicatat')
    returning fabric_types.id into type_id;
  end if;

  insert into public.fabrics (brand_id, supplier_id, fabric_type_id, name, short_code, unit)
  values (
    find_or_add_fabric.brand_id,
    private.unknown_supplier(find_or_add_fabric.brand_id),
    type_id,
    trim(find_or_add_fabric.name),
    coalesce(
      upper(private.clean_text(find_or_add_fabric.short_code)),
      private.free_short_code(find_or_add_fabric.brand_id, find_or_add_fabric.name, '{}')
    ),
    'yard'
  )
  returning fabrics.id into found_id;
  perform private.find_or_add_colorway(find_or_add_fabric.brand_id, found_id, null, 'Belum dicatat');
  return found_id;
end
$$;

create function private.lock_doubleco_order(order_id uuid) returns private.doubleco_orders
language plpgsql set search_path = ''
as $$
declare
  ordered private.doubleco_orders;
begin
  perform from public.work_orders as orders where orders.id = lock_doubleco_order.order_id for update;
  perform from public.product_models as models
  where lock_doubleco_order.order_id in (models.id, models.work_order_id) and models.voided_at is null
  for update;
  select * into ordered from private.doubleco_orders as orders where orders.id = lock_doubleco_order.order_id;
  if ordered.voided_at is not null then
    raise exception 'This work order was already voided' using errcode = 'WO001';
  end if;
  return ordered;
end
$$;

create function public.save_doubleco_order(
  order_id uuid,
  brand_id uuid,
  cutter_name text,
  ordered_on date,
  fabric_name text,
  short_code text default null,
  combination_name text default null,
  size_names text[] default null,
  pattern_code text default null,
  change_note text default null,
  note text default null,
  level public.wage_level default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  kept public.work_orders;
  fabric_id uuid;
  wanted_code text := upper(private.clean_text(save_doubleco_order.short_code));
  code text;
begin
  perform private.require_brand(save_doubleco_order.brand_id, '{cutting,fabric_warehouse}');
  select * into kept from public.work_orders as orders where orders.id = save_doubleco_order.order_id;
  fabric_id := private.find_or_add_fabric(save_doubleco_order.brand_id, save_doubleco_order.fabric_name, wanted_code);

  code := public.save_work_order(
    save_doubleco_order.order_id,
    save_doubleco_order.brand_id,
    private.find_or_add_cutter(save_doubleco_order.brand_id, save_doubleco_order.cutter_name),
    save_doubleco_order.ordered_on,
    fabric_id,
    array(
      select private.find_or_add_fabric(save_doubleco_order.brand_id, wanted.name)
      from regexp_split_to_table(save_doubleco_order.combination_name, ',') as wanted (name)
      where private.clean_text(wanted.name) is not null
    ),
    case
      when save_doubleco_order.size_names is null then array(
        select chosen.size_id from public.work_order_sizes as chosen where chosen.work_order_id = kept.id
      )
      else array(
        select private.find_or_add_size(save_doubleco_order.brand_id, wanted.name)
        from unnest(save_doubleco_order.size_names) as wanted (name)
      )
    end,
    save_doubleco_order.pattern_code,
    save_doubleco_order.change_note,
    save_doubleco_order.note,
    kept.photo_path,
    wanted_code
  );

  if save_doubleco_order.level is not null then
    insert into public.work_order_wages as wages (brand_id, work_order_id, level)
    values (save_doubleco_order.brand_id, save_doubleco_order.order_id, save_doubleco_order.level)
    on conflict on constraint work_order_wages_work_order_id_key do update set level = excluded.level
    where wages.level <> excluded.level;
  end if;
  return code;
end
$$;

create function public.save_doubleco_wage(
  order_id uuid,
  level public.wage_level default null,
  own_wage bigint default null
) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  ordered private.doubleco_orders := private.lock_doubleco_order(save_doubleco_wage.order_id);
  wanted_level public.wage_level := coalesce(save_doubleco_wage.level, ordered.level);
begin
  perform private.require_brand(ordered.brand_id, '{}');
  if wanted_level is null then
    raise exception 'This work order has no wage level yet' using errcode = 'DS002';
  end if;
  if ordered.product_model_id is null then
    insert into public.work_order_wages (brand_id, work_order_id, level, own_wage)
    values (ordered.brand_id, ordered.work_order_id, wanted_level, save_doubleco_wage.own_wage)
    on conflict on constraint work_order_wages_work_order_id_key do update
    set level = excluded.level, own_wage = excluded.own_wage;
  else
    perform public.save_model_wage(ordered.product_model_id, wanted_level, save_doubleco_wage.own_wage);
  end if;
  return (
    select count(*) from public.sewing_cards as cards
    where cards.product_model_id = ordered.product_model_id
      and cards.voided_at is null and cards.wage_payment_id is null and not cards.is_past
  );
end
$$;

create function private.start_doubleco_cut(ordered private.doubleco_orders, cut_on date) returns uuid
language plpgsql set search_path = ''
as $$
declare
  new_id uuid := gen_random_uuid();
begin
  perform private.require_brand(ordered.brand_id, '{cutting,fabric_warehouse}');
  if start_doubleco_cut.cut_on is null
    or start_doubleco_cut.cut_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Sewing starts between the cut and today' using errcode = 'KJ004';
  end if;
  insert into public.product_models (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, repeat_number, main_fabric_id, short_code, code, cut_on,
    work_order_id, photo_path
  )
  select
    new_id, orders.brand_id, orders.fiscal_period_id, orders.cutter_id, orders.sequence_number, orders.repeat_number,
    orders.main_fabric_id, orders.short_code, orders.code, start_doubleco_cut.cut_on, orders.id, orders.photo_path
  from public.work_orders as orders where orders.id = ordered.work_order_id;
  return new_id;
end
$$;

create function private.add_doubleco_pieces(model public.product_models, bundles jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  colorway_id uuid;
begin
  if exists (select from public.fabric_usages as usages where usages.product_model_id = model.id) then
    return;
  end if;
  colorway_id := private.find_or_add_colorway(model.brand_id, model.main_fabric_id, null, 'Belum dicatat');

  with missing as (
    select bundle.size_id, sum(bundle.quantity) - coalesce((
      select sum(results.remaining) from private.uncarded_results as results
      where results.product_model_id = model.id and results.size_id = bundle.size_id
    ), 0) as quantity
    from jsonb_to_recordset(add_doubleco_pieces.bundles) as bundle (size_id uuid, quantity integer)
    group by bundle.size_id
  ), added as (
    update public.cutting_results as results set quantity = results.quantity + missing.quantity
    from missing
    where results.product_model_id = model.id and results.size_id = missing.size_id
      and results.fabric_colorway_id = colorway_id and missing.quantity > 0
    returning results.size_id
  )
  insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
  select model.brand_id, model.id, colorway_id, missing.size_id, missing.quantity
  from missing
  where missing.quantity > 0 and missing.size_id not in (select added.size_id from added);
end
$$;

create function public.record_doubleco_bundles(order_id uuid, taken_on date, bundles jsonb) returns text[]
language plpgsql security definer set search_path = ''
as $$
declare
  ordered private.doubleco_orders := private.lock_doubleco_order(record_doubleco_bundles.order_id);
  model public.product_models;
  sized jsonb;
begin
  perform private.require_brand(ordered.brand_id, '{sewing}');
  if ordered.level is null then
    raise exception 'This work order has no wage level yet' using errcode = 'DS002';
  end if;
  if exists (
    select from jsonb_to_recordset(record_doubleco_bundles.bundles) as bundle (quantity integer)
    where bundle.quantity is null or bundle.quantity not between 1 and 10000
  ) or coalesce(jsonb_array_length(record_doubleco_bundles.bundles), 0) not between 1 and 200 then
    raise exception 'Between 1 and 200 cards can be made at once' using errcode = 'KJ005';
  end if;

  select jsonb_agg(
    jsonb_build_object('size_id', sizes.id, 'quantity', (item.value ->> 'quantity')::integer) order by item.place
  ) into sized
  from (
    select names.name, private.find_or_add_size(ordered.brand_id, names.name) as id
    from (
      select distinct bundle.size as name
      from jsonb_to_recordset(record_doubleco_bundles.bundles) as bundle (size text)
    ) as names
  ) as sizes
  join jsonb_array_elements(record_doubleco_bundles.bundles) with ordinality as item (value, place)
    on item.value ->> 'size' = sizes.name;

  if ordered.product_model_id is null then
    ordered.product_model_id := private.start_doubleco_cut(ordered, record_doubleco_bundles.taken_on);
  end if;
  select * into model from public.product_models as models where models.id = ordered.product_model_id;
  perform private.add_doubleco_pieces(model, sized);
  return array(
    select issued.number
    from public.issue_sewing_cards(model.id, record_doubleco_bundles.taken_on, ordered.level, sized) as issued
  );
end
$$;

create function public.void_doubleco_order(order_id uuid, reason text, with_cards boolean default false) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered private.doubleco_orders := private.lock_doubleco_order(void_doubleco_order.order_id);
  card public.sewing_cards;
  inspection_id uuid;
begin
  perform private.require_brand(ordered.brand_id, '{cutting,fabric_warehouse,sewing}');
  if ordered.cards > 0 and not void_doubleco_order.with_cards then
    raise exception 'This work order already has sewing cards' using errcode = 'DS003';
  end if;

  for card in
    select * from public.sewing_cards as cards
    where cards.product_model_id = ordered.product_model_id and cards.voided_at is null
    order by cards.id
    for update
  loop
    if card.wage_payment_id is not null or card.is_past then
      raise exception 'A card of this work order is already on a wage slip' using errcode = 'DS004';
    end if;
    for inspection_id in
      select rounds.id from public.inspections as rounds
      where rounds.sewing_card_id = card.id and rounds.voided_at is null
      order by rounds.round desc
    loop
      perform public.void_inspection(inspection_id, void_doubleco_order.reason);
    end loop;
    if card.handed_in_on is not null then
      perform public.undo_sewing_card_hand_in(card.id, void_doubleco_order.reason);
    end if;
    perform public.void_sewing_card(card.id, void_doubleco_order.reason);
  end loop;

  if ordered.product_model_id is not null then
    perform public.void_cutting(ordered.product_model_id, void_doubleco_order.reason);
  end if;
  if ordered.work_order_id is not null then
    perform public.void_work_order(ordered.work_order_id, void_doubleco_order.reason);
  end if;
end
$$;

create function public.set_doubleco_photo(order_id uuid, photo_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered private.doubleco_orders := private.lock_doubleco_order(set_doubleco_photo.order_id);
  path text;
begin
  if ordered.product_model_id is not null then
    perform public.set_product_photo(ordered.product_model_id, set_doubleco_photo.photo_id);
    return;
  end if;
  perform private.lock_uncut_order(ordered.work_order_id);
  if set_doubleco_photo.photo_id is not null then
    path := concat_ws('/', ordered.brand_id, ordered.work_order_id, set_doubleco_photo.photo_id);
    perform private.require_photo(path);
  end if;
  update public.work_orders as orders set photo_path = path where orders.id = ordered.work_order_id;
end
$$;

create function public.correct_doubleco_card(
  sewing_card_id uuid,
  quantity integer,
  worker_id uuid,
  sewing_workshop_id uuid,
  reason text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  card public.sewing_cards := private.lock_sewing_card(correct_doubleco_card.sewing_card_id);
  colors jsonb;
begin
  if correct_doubleco_card.quantity is null or correct_doubleco_card.quantity < (
    select count(*) from public.sewing_card_items as items where items.sewing_card_id = card.id
  ) then
    raise exception 'Every color of a card needs its pieces' using errcode = 'KJ015';
  end if;

  with items as (
    select results.fabric_colorway_id as id, kept.quantity, sum(kept.quantity) over () as total,
      sum(kept.quantity - 1) over (order by kept.quantity desc, kept.id) as spare,
      row_number() over (order by kept.quantity desc, kept.id) as place
    from public.sewing_card_items as kept
    join public.cutting_results as results on results.id = kept.cutting_result_id
    where kept.sewing_card_id = card.id
  ), changed as (
    select items.id, items.quantity, case
      when correct_doubleco_card.quantity >= items.total
        then items.quantity + case when items.place = 1 then correct_doubleco_card.quantity - items.total else 0 end
      else items.quantity - greatest(least(
        items.total - correct_doubleco_card.quantity - (items.spare - (items.quantity - 1)), items.quantity - 1
      ), 0)
    end as wanted
    from items
  )
  select jsonb_agg(jsonb_build_object('id', changed.id, 'quantity', changed.wanted)) into colors
  from changed
  having sum(changed.wanted) <> sum(changed.quantity);
  if colors is not null then
    perform public.correct_sewing_card(card.id, colors, correct_doubleco_card.reason);
  end if;

  if (card.worker_id, card.sewing_workshop_id)
    is distinct from (correct_doubleco_card.worker_id, correct_doubleco_card.sewing_workshop_id) then
    perform private.require_reason(correct_doubleco_card.reason);
    if private.is_inspected(card.id) then
      raise exception 'This card was already inspected' using errcode = 'KJ013';
    end if;
    perform public.set_sewing_card_maker(
      card.id, correct_doubleco_card.worker_id, correct_doubleco_card.sewing_workshop_id
    );
  end if;
end
$$;

create function public.reopen_doubleco_payroll(brand_id uuid, pays_on date, reason text) returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  slip public.wage_payments;
  reopened integer := 0;
begin
  perform private.require_brand(reopen_doubleco_payroll.brand_id, '{sewing}');
  for slip in
    select * from public.wage_payments as slips
    where slips.brand_id = reopen_doubleco_payroll.brand_id
      and slips.pays_on = reopen_doubleco_payroll.pays_on
      and slips.voided_at is null
    order by slips.id
  loop
    if slip.paid_on is not null then
      perform public.undo_wage_paid(slip.id, reopen_doubleco_payroll.reason);
    end if;
    perform public.void_wage_payment(slip.id, reopen_doubleco_payroll.reason);
    reopened := reopened + 1;
  end loop;
  return reopened;
end
$$;

create function public.save_doubleco_samples(
  brand_id uuid,
  worker_id uuid,
  occurred_on date,
  high integer,
  low integer
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  old_id uuid;
  sample record;
begin
  perform private.require_brand(save_doubleco_samples.brand_id, '{sewing}');
  perform private.lock_worker(save_doubleco_samples.brand_id, save_doubleco_samples.worker_id);
  for old_id in
    select adjustments.id from public.pay_adjustments as adjustments
    where adjustments.brand_id = save_doubleco_samples.brand_id
      and adjustments.worker_id = save_doubleco_samples.worker_id
      and adjustments.voided_at is null and adjustments.wage_payment_id is null
      and adjustments.reason ~ '^Sampel [0-9]+ x (100|50)\.000$'
  loop
    perform public.void_pay_adjustment(old_id, 'Jumlah sampel diganti');
  end loop;

  for sample in
    select * from (values
      (save_doubleco_samples.high, 100000, '100.000'), (save_doubleco_samples.low, 50000, '50.000')
    ) as rates (quantity, price, shown)
    where rates.quantity > 0
  loop
    perform public.record_pay_adjustment(
      save_doubleco_samples.brand_id, save_doubleco_samples.worker_id, 'addition', sample.quantity::bigint * sample.price,
      format('Sampel %s x %s', sample.quantity, sample.shown), save_doubleco_samples.occurred_on
    );
  end loop;
end
$$;

create function public.correct_doubleco_advance(
  cash_advance_movement_id uuid,
  amount bigint,
  occurred_on date,
  note text,
  cash_account_id uuid,
  reason text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  movement public.cash_advance_movements;
begin
  select * into movement from public.cash_advance_movements as movements
  where movements.id = correct_doubleco_advance.cash_advance_movement_id;
  perform private.require_brand(movement.brand_id, '{sewing}');

  if movement.kind = 'repayment' then
    perform public.void_cash_advance(movement.id, correct_doubleco_advance.reason);
  end if;
  perform public.record_cash_advance(
    movement.brand_id, movement.worker_id, movement.kind, correct_doubleco_advance.amount,
    correct_doubleco_advance.occurred_on, correct_doubleco_advance.cash_account_id, correct_doubleco_advance.note
  );
  if movement.kind <> 'repayment' then
    perform public.void_cash_advance(movement.id, correct_doubleco_advance.reason);
  end if;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.save_doubleco_order(
    uuid, uuid, text, date, text, text, text, text[], text, text, text, public.wage_level
  ),
  public.save_doubleco_wage(uuid, public.wage_level, bigint),
  public.record_doubleco_bundles(uuid, date, jsonb),
  public.void_doubleco_order(uuid, text, boolean),
  public.set_doubleco_photo(uuid, uuid),
  public.correct_doubleco_card(uuid, integer, uuid, uuid, text),
  public.reopen_doubleco_payroll(uuid, date, text),
  public.save_doubleco_samples(uuid, uuid, date, integer, integer),
  public.correct_doubleco_advance(uuid, bigint, date, text, uuid, text)
to authenticated;
