drop function public.preview_cutting(uuid, jsonb, uuid, uuid, text);
drop function private.check_cutting(uuid, date, jsonb);
drop function private.split_fabric_usages(uuid, jsonb);

create function private.split_fabric_usages(
  brand_id uuid, usages jsonb, product_model_id uuid default null
) returns table (
  place bigint,
  fabric_id uuid,
  colorway_id uuid,
  wanted numeric,
  lot_id uuid,
  lot_code text,
  purchased_on date,
  remaining numeric,
  quantity numeric
)
language sql stable set search_path = ''
as $$
  with available as (
    select
      stock.lot_id,
      stock.purchased_on,
      stock.remaining + coalesce(own.quantity, 0) as available,
      own.id is null as is_other
    from private.fabric_stock as stock
    left join public.fabric_usages as own
      on own.fabric_lot_id = stock.lot_id and own.product_model_id = split_fabric_usages.product_model_id
    where stock.brand_id = split_fabric_usages.brand_id
  ), entered as (
    select
      entry.place,
      (entry.value ->> 'colorway_id')::uuid as colorway_id,
      (entry.value ->> 'unit')::public.quantity_unit as unit,
      (entry.value ->> 'quantity')::numeric as quantity,
      case when jsonb_typeof(entry.value -> 'lots') = 'array' then entry.value -> 'lots' end as chosen_lots
    from jsonb_array_elements(usages) with ordinality as entry (value, place)
  ), chosen as (
    select
      entered.place,
      (lot.value ->> 'lot_id')::uuid as lot_id,
      private.to_fabric_quantity((lot.value ->> 'quantity')::numeric, entered.unit) as quantity
    from entered
    cross join jsonb_array_elements(entered.chosen_lots) as lot (value)
  ), needed as (
    select
      entered.place,
      colorways.id as colorway_id,
      colorways.fabric_id,
      entered.chosen_lots is not null as is_chosen,
      coalesce(
        case when entered.chosen_lots is null
          then private.to_fabric_quantity(entered.quantity, entered.unit)
          else (select sum(chosen.quantity) from chosen where chosen.place = entered.place)
        end,
        0
      ) as wanted
    from entered
    join public.fabric_colorways as colorways on colorways.id = entered.colorway_id
    where colorways.brand_id = split_fabric_usages.brand_id
  )
  select
    needed.place,
    needed.fabric_id,
    needed.colorway_id,
    needed.wanted,
    lots.id,
    lots.code,
    stock.purchased_on,
    stock.available,
    case when needed.is_chosen
      then coalesce(chosen.quantity, 0)
      else greatest(0, least(
        stock.available,
        needed.wanted - coalesce(sum(stock.available) over (
          partition by needed.place
          order by stock.is_other, stock.purchased_on, lots.created_at, lots.code
          rows between unbounded preceding and 1 preceding
        ), 0)
      ))
    end
  from needed
  left join (
    public.fabric_lots as lots
    join available as stock on stock.lot_id = lots.id and stock.available > 0
  ) on lots.fabric_colorway_id = needed.colorway_id
  left join chosen on chosen.place = needed.place and chosen.lot_id = lots.id
  order by needed.place, stock.purchased_on, lots.created_at, lots.code
$$;

create function private.check_cutting(
  brand_id uuid, cut_on date, usages jsonb, product_model_id uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  if check_cutting.cut_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A cut cannot be in the future' using errcode = 'CT002';
  end if;

  if jsonb_array_length(check_cutting.usages) = 0 then
    raise exception 'A cut needs fabric' using errcode = 'CT003';
  end if;
  if exists (
    select from jsonb_to_recordset(check_cutting.usages) as entered (colorway_id uuid, unit public.quantity_unit)
    left join public.fabric_colorways as colorways
      on colorways.id = entered.colorway_id and colorways.brand_id = check_cutting.brand_id
    where colorways.id is null
  ) then
    raise exception 'This fabric belongs to another brand' using errcode = '42501';
  end if;
  if exists (
    select from jsonb_to_recordset(check_cutting.usages) as entered (colorway_id uuid, unit public.quantity_unit)
    join public.fabric_colorways as colorways on colorways.id = entered.colorway_id
    join public.fabrics on fabrics.id = colorways.fabric_id
    where (fabrics.unit = 'panel') <> (entered.unit = 'panel')
  ) then
    raise exception 'This fabric is counted in another unit' using errcode = 'FB003';
  end if;

  if exists (
    select from private.split_fabric_usages(
      check_cutting.brand_id, check_cutting.usages, check_cutting.product_model_id
    ) as split
    group by split.place, split.wanted
    having split.wanted <= 0
      or coalesce(sum(split.quantity), 0) <> split.wanted
      or bool_or(split.quantity > split.remaining)
  ) then
    raise exception 'There is not enough of this fabric left' using errcode = 'CT003';
  end if;
end
$$;

create function public.preview_cutting(
  brand_id uuid,
  usages jsonb,
  cutter_id uuid default null,
  main_fabric_id uuid default null,
  short_code text default null,
  product_model_id uuid default null
) returns table (
  fabric_id uuid,
  fabric_short_code text,
  code text,
  colorways jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(preview_cutting.brand_id, '{cutting,fabric_warehouse}');

  return query
  with split as (
    select * from private.split_fabric_usages(
      preview_cutting.brand_id, preview_cutting.usages, preview_cutting.product_model_id
    )
  ), needed as (
    select
      split.place,
      split.fabric_id,
      split.colorway_id,
      split.wanted,
      split.wanted - coalesce(sum(least(split.quantity, split.remaining)), 0) as missing,
      coalesce(jsonb_agg(
        jsonb_build_object(
          'lot_id', split.lot_id,
          'code', split.lot_code,
          'purchased_on', split.purchased_on,
          'remaining', split.remaining,
          'quantity', split.quantity
        )
        order by split.purchased_on, split.lot_code
      ) filter (where split.lot_id is not null), '[]') as lots
    from split
    group by split.place, split.fabric_id, split.colorway_id, split.wanted
  ), main as (
    select fabrics.id, fabrics.short_code
    from needed
    join public.fabrics on fabrics.id = needed.fabric_id
    group by fabrics.id
    order by
      fabrics.id = preview_cutting.main_fabric_id desc nulls last,
      fabrics.unit = 'yard' desc,
      sum(needed.wanted) desc,
      min(needed.place)
    limit 1
  ), named as (
    select main.id, coalesce(upper(private.clean_text(preview_cutting.short_code)), main.short_code) as short_code
    from main
  )
  select
    named.id,
    named.short_code,
    (
      select private.model_code(cutters.initials, private.next_model_number(cutters.id), named.short_code)
      from public.cutters
      where cutters.id = preview_cutting.cutter_id and cutters.brand_id = preview_cutting.brand_id
    ),
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'colorway_id', needed.colorway_id,
          'wanted', needed.wanted,
          'missing', needed.missing,
          'lots', needed.lots
        )
        order by needed.place
      )
      from needed
    ), '[]')
  from (values (1)) as one
  left join named on true;
end
$$;

alter table public.cutting_results drop constraint cutting_results_quantity_check;
alter table public.cutting_results add constraint cutting_results_quantity_check check (quantity >= 0);

create or replace function private.cutting_result_lines(product_model_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object('id', cut.id, 'name', cut.name, 'quantity', cut.quantity, 'sizes', cut.sizes)
    order by length(cut.code), cut.code, cut.name
  ), '[]')
  from (
    select
      colorways.id,
      colorways.code,
      concat_ws(' · ', colorways.code, colors.name) as name,
      sum(results.quantity) as quantity,
      jsonb_agg(
        jsonb_build_object('id', sizes.id, 'name', sizes.name, 'quantity', results.quantity)
        order by sizes.sort_order, sizes.name
      ) as sizes
    from public.cutting_results as results
    join public.sizes on sizes.id = results.size_id
    join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
    join public.colors on colors.id = colorways.color_id
    where results.product_model_id = cutting_result_lines.product_model_id and results.quantity > 0
    group by colorways.id, colors.name
  ) as cut
$$;

create or replace view private.uncarded_results with (security_invoker = true) as
  select
    results.id as cutting_result_id,
    results.brand_id,
    results.product_model_id,
    results.size_id,
    results.fabric_colorway_id,
    results.quantity,
    results.quantity - coalesce((
      select sum(items.quantity)
      from public.sewing_card_items as items
      join public.sewing_cards as cards on cards.id = items.sewing_card_id
      where items.cutting_result_id = results.id and cards.voided_at is null
    ), 0)::integer as remaining
  from public.cutting_results as results
  where results.quantity > 0;

drop trigger add_cut_item on public.cutting_results;
drop function private.add_cut_item();

create function private.keep_cut_item() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and new.quantity = 0 then
    raise exception 'A color and size starts with at least one piece' using errcode = '23514';
  end if;
  if tg_op <> 'DELETE' and new.quantity > 0 then
    insert into public.product_items (brand_id, product_model_id, fabric_colorway_id, size_id)
    values (new.brand_id, new.product_model_id, new.fabric_colorway_id, new.size_id)
    on conflict do nothing;
  else
    delete from public.product_items as items
    where items.product_model_id = old.product_model_id
      and items.fabric_colorway_id = old.fabric_colorway_id
      and items.size_id = old.size_id;
  end if;
  return null;
exception when foreign_key_violation then
  raise exception 'This color and size already moved in stock' using errcode = 'CT008';
end
$$;

create trigger keep_cut_item after insert or update of quantity or delete on public.cutting_results
for each row execute function private.keep_cut_item();

insert into private.draft_forms (form_name, roles) values
  ('cutting_correction', '{cutting,fabric_warehouse}');

create function public.get_cutting(product_model_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  model public.product_models;
begin
  select * into model from public.product_models where product_models.id = get_cutting.product_model_id;
  if model.id is null then
    return null;
  end if;
  perform private.require_brand(model.brand_id, '{cutting,fabric_warehouse}');

  return jsonb_build_object(
    'id', model.id,
    'code', model.code,
    'cutter_id', model.cutter_id,
    'main_fabric_id', model.main_fabric_id,
    'cut_on', model.cut_on,
    'note', model.note,
    'is_voided', model.voided_at is not null,
    'usages', (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'fabric_id', lots.fabric_id,
          'unit', fabrics.unit,
          'colorway_id', lots.fabric_colorway_id,
          'lot_id', lots.id,
          'quantity', usages.quantity
        )
        order by lots.fabric_id <> model.main_fabric_id, fabrics.name, lots.code
      ), '[]')
      from public.fabric_usages as usages
      join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
      join public.fabrics on fabrics.id = lots.fabric_id
      where usages.product_model_id = model.id
    ),
    'results', private.cutting_result_lines(model.id)
  );
end
$$;

create function private.correct_fabric_usages(model public.product_models, usages jsonb) returns void
language plpgsql set search_path = ''
as $$
declare
  split jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('lot_id', taken.lot_id, 'quantity', taken.quantity)), '[]') into split
  from private.split_fabric_usages(model.brand_id, correct_fabric_usages.usages, model.id) as taken
  where taken.quantity > 0;

  delete from public.fabric_usages as own
  where own.product_model_id = model.id
    and own.fabric_lot_id not in (select taken.lot_id from jsonb_to_recordset(split) as taken (lot_id uuid));

  insert into public.fabric_usages as own (brand_id, product_model_id, fabric_lot_id, quantity)
  select model.brand_id, model.id, taken.lot_id, taken.quantity
  from jsonb_to_recordset(split) as taken (lot_id uuid, quantity numeric)
  on conflict (product_model_id, fabric_lot_id) do update set quantity = excluded.quantity
  where own.quantity <> excluded.quantity;
end
$$;

create function private.correct_cutting_results(model public.product_models, results jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  if correct_cutting_results.results = '[]' or exists (
    select from jsonb_to_recordset(correct_cutting_results.results) as entered (colorway_id uuid, quantity integer)
    left join public.fabric_colorways as colorways
      on colorways.id = entered.colorway_id and colorways.fabric_id = model.main_fabric_id
    where colorways.id is null or entered.quantity is null or entered.quantity < 1
  ) then
    raise exception 'A cut needs the pieces of its main fabric' using errcode = 'CT004';
  end if;

  if exists (
    select from public.sewing_card_items as items
    join public.sewing_cards as cards on cards.id = items.sewing_card_id
    join public.cutting_results as own on own.id = items.cutting_result_id
    left join jsonb_to_recordset(correct_cutting_results.results)
      as entered (colorway_id uuid, size_id uuid, quantity integer)
      on entered.colorway_id = own.fabric_colorway_id and entered.size_id = own.size_id
    where own.product_model_id = model.id and cards.voided_at is null
    group by own.id, entered.quantity
    having sum(items.quantity) > coalesce(entered.quantity, 0)
  ) then
    raise exception 'The sewing cards hold more pieces' using errcode = 'CT007';
  end if;

  delete from public.cutting_results as own
  where own.product_model_id = model.id
    and not exists (
      select from jsonb_to_recordset(correct_cutting_results.results) as entered (colorway_id uuid, size_id uuid)
      where entered.colorway_id = own.fabric_colorway_id and entered.size_id = own.size_id
    )
    and not exists (select from public.sewing_card_items as items where items.cutting_result_id = own.id);

  update public.cutting_results as own set quantity = 0
  where own.product_model_id = model.id
    and own.quantity > 0
    and not exists (
      select from jsonb_to_recordset(correct_cutting_results.results) as entered (colorway_id uuid, size_id uuid)
      where entered.colorway_id = own.fabric_colorway_id and entered.size_id = own.size_id
    );

  insert into public.cutting_results as own (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
  select model.brand_id, model.id, entered.colorway_id, entered.size_id, entered.quantity
  from jsonb_to_recordset(correct_cutting_results.results)
    as entered (colorway_id uuid, size_id uuid, quantity integer)
  on conflict (product_model_id, fabric_colorway_id, size_id) do update set quantity = excluded.quantity
  where own.quantity <> excluded.quantity;
end
$$;

create function public.correct_cutting(
  product_model_id uuid,
  cut_on date,
  usages jsonb,
  results jsonb,
  reason text,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models;
  own_usages jsonb;
begin
  select * into model from public.product_models
  where product_models.id = correct_cutting.product_model_id
  for update;
  perform private.require_brand(model.brand_id, '{cutting,fabric_warehouse}');
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;
  perform private.require_void(model.brand_id, model.created_by, model.created_at, correct_cutting.reason);

  select coalesce(jsonb_agg(jsonb_build_object('colorway_id', lots.fabric_colorway_id)), '[]') into own_usages
  from public.fabric_usages as own
  join public.fabric_lots as lots on lots.id = own.fabric_lot_id
  where own.product_model_id = model.id;

  if own_usages = '[]' and correct_cutting.usages = '[]' then
    if correct_cutting.cut_on > (now() at time zone 'Asia/Jakarta')::date then
      raise exception 'A cut cannot be in the future' using errcode = 'CT002';
    end if;
  else
    perform private.lock_fabric_lots(own_usages || correct_cutting.usages);
    perform private.check_cutting(model.brand_id, correct_cutting.cut_on, correct_cutting.usages, model.id);
  end if;
  if exists (
    select from public.sewing_cards as cards
    where cards.product_model_id = model.id and cards.voided_at is null and cards.taken_on < correct_cutting.cut_on
  ) then
    raise exception 'Sewing started before this day' using errcode = 'CT006';
  end if;

  perform private.correct_fabric_usages(model, correct_cutting.usages);
  perform private.correct_cutting_results(model, correct_cutting.results);
  if correct_cutting.usages <> '[]' then
    perform private.require_cut_colors(model.id);
  end if;

  update public.product_models as current_model set
    cut_on = correct_cutting.cut_on,
    note = private.clean_text(correct_cutting.note)
  where current_model.id = model.id
    and (current_model.cut_on, current_model.note)
      is distinct from (correct_cutting.cut_on, private.clean_text(correct_cutting.note));

  perform private.finish_draft(correct_cutting.draft_id, correct_cutting.editing_key);
end
$$;

create function public.correct_sewing_card(sewing_card_id uuid, colors jsonb, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  card public.sewing_cards := private.lock_sewing_card(correct_sewing_card.sewing_card_id);
begin
  if card.wage_payment_id is not null then
    raise exception 'This card is already on a wage slip' using errcode = 'KJ014';
  end if;
  if private.is_inspected(card.id) then
    raise exception 'This card was already inspected' using errcode = 'KJ013';
  end if;
  perform private.require_reason(correct_sewing_card.reason);
  perform from public.product_models as models where models.id = card.product_model_id for update;

  if exists (
    select from jsonb_to_recordset(correct_sewing_card.colors) as entered (id uuid, quantity integer)
    left join (
      public.sewing_card_items as items
      join public.cutting_results as results
        on results.id = items.cutting_result_id and items.sewing_card_id = card.id
    ) on results.fabric_colorway_id = entered.id
    where items.id is null or entered.quantity is null or entered.quantity not between 1 and 100000
  ) then
    raise exception 'Every color of a card needs its pieces' using errcode = 'KJ015';
  end if;

  with corrected as (
    select items.id, items.cutting_result_id, entered.quantity, entered.quantity - items.quantity as difference
    from jsonb_to_recordset(correct_sewing_card.colors) as entered (id uuid, quantity integer)
    join public.cutting_results as results on results.fabric_colorway_id = entered.id
    join public.sewing_card_items as items on items.cutting_result_id = results.id and items.sewing_card_id = card.id
    where entered.quantity <> items.quantity
  ), changed as (
    update public.sewing_card_items as items set quantity = corrected.quantity
    from corrected where items.id = corrected.id
  )
  update public.cutting_results as results set quantity = results.quantity + corrected.difference
  from corrected where results.id = corrected.cutting_result_id;
end
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  public.preview_cutting, public.get_cutting, public.correct_cutting, public.correct_sewing_card
from public, anon;
grant execute on function
  public.preview_cutting, public.get_cutting, public.correct_cutting, public.correct_sewing_card
to authenticated;
