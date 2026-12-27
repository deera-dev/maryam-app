create function private.patch_function(target text, changes text[][], is_replaced boolean default false) returns void
language plpgsql set search_path = ''
as $$
declare
  found_function regprocedure := case
    when strpos(patch_function.target, '(') > 0 then patch_function.target::regprocedure
    else patch_function.target::regproc::oid::regprocedure
  end;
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

create function private.patch_view(target regclass, changes text[][], options text default '') returns void
language plpgsql set search_path = ''
as $$
declare
  definition text := pg_get_viewdef(patch_view.target);
begin
  for place in 1 .. array_length(patch_view.changes, 1) loop
    if strpos(definition, changes[place][1]) = 0 then
      raise exception 'The view % changed: % is not in it', target, changes[place][1];
    end if;
    definition := replace(definition, changes[place][1], changes[place][2]);
  end loop;
  execute format('create or replace view %s %s as %s', patch_view.target, patch_view.options, definition);
end
$$;

alter table public.product_items add column is_dropped boolean not null default false;

create or replace view private.product_item_names as
select
  items.id,
  items.brand_id,
  items.product_model_id,
  items.size_id,
  sizes.name as size_name,
  sizes.sort_order as size_order,
  colors.id as color_id,
  concat_ws(' · ', colorways.code, colors.name) as color_name,
  colors.name as plain_color_name,
  row(length(colorways.code), colorways.code, colors.name, items.fabric_colorway_id)::text as color_order,
  items.is_dropped
from public.product_items as items
join public.sizes on sizes.id = items.size_id
left join public.fabric_colorways as colorways on colorways.id = items.fabric_colorway_id
join public.colors on colors.id = coalesce(colorways.color_id, items.color_id);

select private.patch_view('private.stock_sets', array[
  ['(items.brand_id = places.brand_id))', '(items.brand_id = places.brand_id) AND (NOT items.is_dropped))']
]);
select private.patch_function('private.stock_places', array[
  ['items.size_id = sets.size_id
', 'items.size_id = sets.size_id and not items.is_dropped
']
]);
select private.patch_function('private.sellable_sizes', array[
  ['where items.product_model_id = sellable_sizes.product_model_id
', 'where items.product_model_id = sellable_sizes.product_model_id and not items.is_dropped
']
]);
select private.patch_function('private.product_prices', array[
  ['where items.product_model_id = product_prices.product_model_id
', 'where items.product_model_id = product_prices.product_model_id and not items.is_dropped
']
]);
select private.patch_function('public.get_product_minimums', array[
  ['where items.product_model_id = model.id', 'where items.product_model_id = model.id and not items.is_dropped']
]);
select private.patch_function('public.list_model_items', array[
  ['where items.product_model_id = list_model_items.product_model_id', 'where items.product_model_id = list_model_items.product_model_id and not items.is_dropped']
]);
select private.patch_function('public.record_opening_stock', array[
  ['    where piece.color_id is not null
    on conflict do nothing;
', '    where piece.color_id is not null
    on conflict do nothing;
    update public.product_items as items set is_dropped = false
    from jsonb_to_recordset(record_opening_stock.pieces) as piece (color_id uuid, size_id uuid)
    where items.product_model_id = record_opening_stock.product_model_id and items.is_dropped
      and items.color_id = piece.color_id and items.size_id = piece.size_id;
']
]);
select private.patch_function('public.void_opening_stock', array[
  ['  perform private.reverse_stock_movements(''opening_stock'', opening.id);
', '  perform private.reverse_stock_movements(''opening_stock'', opening.id);
  perform private.drop_unmoved_items(opening.product_model_id);
']
]);

create function private.drop_unmoved_items(product_model_id uuid) returns void
language sql set search_path = ''
as $$
  update public.product_items as items set is_dropped = true
  where items.product_model_id = drop_unmoved_items.product_model_id
    and items.color_id is not null
    and not items.is_dropped
    and not exists (
      select from public.stock_movements as movements
      where movements.product_item_id = items.id
        and movements.reversed_movement_id is null
        and not exists (
          select from public.stock_movements as reversals where reversals.reversed_movement_id = movements.id
        )
    )
$$;

select private.drop_unmoved_items(openings.product_model_id)
from (select distinct product_model_id from public.stock_openings where voided_at is not null) as openings;

create function public.undo_goods_receipt(delivery_note_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  delivery public.delivery_notes;
begin
  select * into delivery from public.delivery_notes
  where delivery_notes.id = undo_goods_receipt.delivery_note_id
  for no key update;
  perform private.require_brand(delivery.brand_id, '{distribution,cashier}');
  if delivery.received_at is null then
    raise exception 'These goods were not received yet' using errcode = 'DN005';
  end if;
  if not private.receives_at(delivery.brand_id, delivery.to_location_id) then
    raise exception 'Someone else receives goods here' using errcode = '42501';
  end if;
  perform private.require_void(
    delivery.brand_id, delivery.received_by, delivery.received_at, undo_goods_receipt.reason
  );

  perform private.lock_product_items(array(
    select items.product_item_id from public.delivery_note_items as items where items.delivery_note_id = delivery.id
  ));
  insert into public.stock_movements (
    brand_id, product_item_id, location_id, quantity, source_type, source_id, document_number, reversed_movement_id
  )
  select
    movements.brand_id, movements.product_item_id, movements.location_id, -movements.quantity,
    movements.source_type, movements.source_id, movements.document_number, movements.id
  from public.stock_movements as movements
  where movements.source_type = 'delivery_note'
    and movements.source_id = delivery.id
    and movements.quantity > 0
    and movements.reversed_movement_id is null
    and not exists (
      select from public.stock_movements as reversals where reversals.reversed_movement_id = movements.id
    );
  if exists (
    select from private.stock_balances as balances
    join public.delivery_note_items as items
      on items.product_item_id = balances.product_item_id and items.delivery_note_id = delivery.id
    where balances.quantity < 0
  ) then
    raise exception 'Some of these goods have already left' using errcode = 'ST002';
  end if;

  update public.delivery_note_items as items set
    received_quantity = null, reason = null, reason_note = null, settlement = null, settled_at = null, settled_by = null
  where items.delivery_note_id = delivery.id;
  update public.delivery_notes as current_note set received_at = null, received_by = null
  where current_note.id = delivery.id;
end
$$;
revoke execute on function public.undo_goods_receipt(uuid, text) from public, anon;
grant execute on function public.undo_goods_receipt(uuid, text) to authenticated;

select private.patch_function('public.get_delivery_note', array[
  ['models jsonb)', 'models jsonb, can_undo_receipt boolean, own_undo_until timestamp with time zone)'],
  ['    private.delivered_models(delivery.id)
', '    private.delivered_models(delivery.id),
    delivery.received_at is not null
      and private.receives_at(delivery.brand_id, delivery.to_location_id)
      and (
        private.own_void_until(delivery.received_by, delivery.received_at) is not null
        or private.holds_permission(delivery.brand_id, ''void_transaction'')
      ),
    case
      when delivery.received_at is not null then private.own_void_until(delivery.received_by, delivery.received_at)
    end
']
], true);
revoke execute on function public.get_delivery_note(uuid) from public, anon;
grant execute on function public.get_delivery_note(uuid) to authenticated;

create function public.correct_past_model(
  product_model_id uuid,
  cutter_id uuid,
  sequence_number integer,
  main_fabric_id uuid,
  cut_on date,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models;
  cutter public.cutters;
  fabric public.fabrics;
begin
  select * into model from public.product_models as models
  where models.id = correct_past_model.product_model_id
  for update;
  perform private.require_brand(model.brand_id, '{}');
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;
  if exists (
    select from public.cutting_results as results where results.product_model_id = model.id
  ) or exists (
    select from public.fabric_usages as usages where usages.product_model_id = model.id
  ) then
    raise exception 'This code has a cut' using errcode = 'CT013';
  end if;
  if correct_past_model.cut_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A cut cannot be in the future' using errcode = 'CT002';
  end if;

  select * into cutter from public.cutters
  where cutters.id = correct_past_model.cutter_id and cutters.brand_id = model.brand_id
  for no key update;
  select * into fabric from public.fabrics
  where fabrics.id = correct_past_model.main_fabric_id and fabrics.brand_id = model.brand_id;
  if cutter.id is null or fabric.id is null then
    raise exception 'This cutter or fabric belongs to another brand' using errcode = '42501';
  end if;

  update public.product_models as current_model set
    cutter_id = cutter.id,
    sequence_number = correct_past_model.sequence_number,
    main_fabric_id = fabric.id,
    short_code = fabric.short_code,
    code = private.model_code(cutter.initials, correct_past_model.sequence_number, fabric.short_code),
    cut_on = correct_past_model.cut_on,
    fiscal_period_id = case
      when current_model.cut_on = correct_past_model.cut_on then current_model.fiscal_period_id
      else private.fiscal_period_on(model.brand_id, correct_past_model.cut_on)
    end,
    note = private.clean_text(correct_past_model.note)
  where current_model.id = model.id;

  if exists (
    select from public.work_orders as orders
    join public.product_models as saved on saved.id = model.id
    where orders.cutter_id = saved.cutter_id and orders.fiscal_period_id = saved.fiscal_period_id
      and orders.sequence_number = saved.sequence_number and orders.repeat_number = saved.repeat_number
      and orders.voided_at is null
  ) then
    raise exception 'This number is on a work order' using errcode = 'WO004';
  end if;
  perform private.finish_draft(correct_past_model.draft_id, correct_past_model.editing_key);
end
$$;
revoke execute on function public.correct_past_model(uuid, uuid, integer, uuid, date, text, uuid, uuid) from public, anon;
grant execute on function public.correct_past_model(uuid, uuid, integer, uuid, date, text, uuid, uuid) to authenticated;

drop function private.patch_view(regclass, text[], text);
drop function private.patch_function(text, text[], boolean);
