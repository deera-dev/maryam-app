begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(13);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'sewing'),
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'fabric_warehouse');
insert into public.workers (id, brand_id, code, name) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari');
insert into public.reject_reasons (id, brand_id, name, is_sewing_fault) values
  (tests.id('reason', 'crooked'), tests.id('brand', 'a'), 'Crooked seam', true);
insert into public.wage_rates (brand_id, sewing_workshop_id, level, amount, effective_from) values
  (tests.id('brand', 'a'), null, 'medium', 2000, tests.today());

create function tests.save(
  name text, cutter text default 'wawan ', fabric text default 'WOLFIS', code text default null,
  sizes text[] default '{size a}', level text default 'medium', combination text default null
) returns text language sql
as $$
  select public.save_doubleco_order(
    tests.id('order', name), tests.id('brand', 'a'), cutter, tests.today(), fabric, code, combination, sizes,
    'p-1', null, 'Example', level::public.wage_level
  )
$$;
create function tests.bundles(name text, sizes text[], quantities integer[]) returns integer language sql
as $$
  select cardinality(public.record_doubleco_bundles(tests.id('order', name), tests.today(), (
    select jsonb_agg(jsonb_build_object('size', bundle.size, 'quantity', bundle.quantity) order by bundle.place)
    from unnest(sizes, quantities) with ordinality as bundle (size, quantity, place)
  )))
$$;
create function tests.card(place integer) returns uuid language sql security definer
as $$
  select id from public.sewing_cards
  where brand_id = tests.id('brand', 'a') and number like '%-' || lpad(place::text, 4, '0')
$$;
create function tests.model_of(order_name text) returns uuid language sql security definer
as $$ select id from public.product_models where work_order_id = tests.id('order', order_name) and voided_at is null $$;
create function tests.fill(order_name text, usages jsonb, pieces jsonb default null) returns integer language sql
as $$
  select public.record_cut_fabrics(tests.id('brand', 'a'), jsonb_build_array(jsonb_build_object(
    'product_model_id', tests.model_of(order_name), 'usages', usages, 'pieces', pieces
  )))
$$;
create function tests.colored(colorway text, quantity integer) returns jsonb language sql
as $$ select jsonb_build_object('colorway_id', tests.id('colorway', colorway), 'quantity', quantity) $$;
create function tests.results(order_name text) returns text language sql security definer
as $$
  select string_agg(concat_ws(' ', colors.name, sizes.name, results.quantity), ', ' order by colors.name, sizes.name)
  from public.cutting_results as results
  join public.sizes on sizes.id = results.size_id
  join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
  join public.colors on colors.id = colorways.color_id
  where results.product_model_id = tests.model_of(order_name) and results.quantity > 0
$$;
create function tests.card_colors(place integer) returns text language sql security definer
as $$
  select string_agg(concat_ws(' ', colors.name, items.quantity), ', ' order by colors.name)
  from public.sewing_card_items as items
  join public.cutting_results as results on results.id = items.cutting_result_id
  join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
  join public.colors on colors.id = colorways.color_id
  where items.sewing_card_id = tests.card(place)
$$;
create function tests.goods(order_name text) returns text language sql security definer
as $$
  select string_agg(concat_ws(' ', colors.name, sizes.name), ', ' order by colors.name, sizes.name)
  from public.product_items as items
  join public.sizes on sizes.id = items.size_id
  join public.fabric_colorways as colorways on colorways.id = items.fabric_colorway_id
  join public.colors on colors.id = colorways.color_id
  where items.product_model_id = tests.model_of(order_name)
$$;
create function tests.hand_over(order_name text, pieces integer) returns void language sql security definer
as $$
  insert into public.locations (id, brand_id, name, kind)
  values (tests.id('location', 'goods'), tests.id('brand', 'a'), 'Goods', 'finished_goods_warehouse') on conflict do nothing;
  insert into public.finishing_batches (id, brand_id, location_id, document_number)
  values (tests.id('batch', order_name), tests.id('brand', 'a'), tests.id('location', 'goods'), order_name);
  insert into public.finishing_batch_items (brand_id, finishing_batch_id, product_item_id, quantity)
  select tests.id('brand', 'a'), tests.id('batch', order_name), items.id, hand_over.pieces
  from public.product_items as items where items.product_model_id = tests.model_of(order_name);
$$;
create function tests.look(card integer, variadic found text[]) returns void language sql security definer
as $$
  select public.record_inspection(tests.card(card), tests.today(), (
    select jsonb_agg(jsonb_build_object(
      'sewing_card_item_id', items.id, 'outcome', split_part(line, ' ', 1),
      'quantity', coalesce(nullif(split_part(line, ' ', 2), '')::integer, checked.remaining),
      'reject_reason_id', case when split_part(line, ' ', 1) <> 'passed' then tests.id('reason', 'crooked') end
    ))
    from public.sewing_card_items as items
    join private.inspected_items as checked on checked.sewing_card_item_id = items.id
    cross join unnest(found) as line
    where items.sewing_card_id = tests.card(card) and checked.remaining > 0
  ))
$$;
create function tests.rounds(card integer) returns text language sql security definer
as $$
  select string_agg(concat_ws(' ', found.round, found.outcome, found.pieces), ', ' order by found.round, found.outcome)
  from (
    select coalesce(case when inspections.voided_at is null then inspections.round::text end, 'voided') as round,
      lines.outcome, sum(lines.quantity) as pieces
    from public.inspections join public.inspection_items as lines on lines.inspection_id = inspections.id
    where inspections.sewing_card_id = tests.card(card)
    group by 1, 2
  ) as found
$$;
create function tests.break_piece(card integer, order_name text, outcome text, pieces integer) returns void language sql security definer
as $$
  insert into public.finishing_defects (
    id, brand_id, product_item_id, sewing_card_id, outcome, reject_reason_id, quantity, found_on
  )
  select tests.id('defect', outcome), tests.id('brand', 'a'), items.id, tests.card(card), outcome::public.inspection_outcome,
    tests.id('reason', 'crooked'), pieces, tests.today()
  from public.product_items as items where items.product_model_id = tests.model_of(order_name)
$$;
create function tests.void_batch(order_name text) returns void language sql security definer
as $$
  update public.finishing_batches set voided_at = now(), void_reason = 'Forgot the color' where id = tests.id('batch', order_name)
$$;
create function tests.batch(order_name text) returns text language sql security definer
as $$
  select concat_ws(' ', sum(lines.quantity), bool_or(private.is_unknown_color(colors.name)))
  from public.finishing_batch_items as lines
  join public.product_items as items on items.id = lines.product_item_id
  join public.fabric_colorways as colorways on colorways.id = items.fabric_colorway_id
  join public.colors on colors.id = colorways.color_id
  where lines.finishing_batch_id = tests.id('batch', order_name)
$$;
create function tests.at_finishing(order_name text) returns text language sql security definer
as $$
  select concat_ws(' ', sum(arrived), sum(rejected), sum(in_repair), sum(remaining), min(remaining) >= 0)
  from private.finishing_items where product_model_id = tests.model_of(order_name)
$$;
create function tests.too_many() returns integer language sql security definer
as $$ select count(*)::integer from private.inspected_items where remaining < 0 $$;
create function tests.deductions() returns text language sql security definer
as $$ select string_agg(quantity::text, ', ' order by quantity) from public.deduction_proposals $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.save('late');
select tests.save('broken');
select tests.bundles('late', '{Size a,Size a}', '{10,6}');
select tests.bundles('broken', '{Size a}', '{4}');
select public.hand_in_sewing_card(tests.card(place), tests.id('worker', 'sari'), null, tests.today())
from generate_series(1, 3) as place;
select tests.look(1, 'passed 5', 'repair 3', 'rejected 2');
select tests.look(1, 'passed 2', 'rejected 1');
select tests.look(2, 'passed 4', 'repair 2');
select tests.look(3, 'passed 4');
select tests.break_piece(1, 'late', 'repair', 2);
select tests.hand_over('late', 3);
select tests.void_batch('late');
select is(tests.rounds(1), '1 passed 5, 1 repair 3, 1 rejected 2, 2 passed 2, 2 rejected 1', 'a card is inspected in rounds');

select tests.sign_in_as('cashier_a');
select tests.fill('late', jsonb_build_array(tests.uses('black', 5), tests.uses('white', 3)),
  jsonb_build_array(tests.colored('black', 10), tests.colored('white', 6)));
select is(tests.results('late'), 'Black Size a 10, White Size a 6', 'an inspected cut still takes its colors');
select is(tests.card_colors(1), 'Black 6, White 4', 'its cards share them');
select is(tests.goods('late'), 'Black Size a, White Size a', 'and so do the goods');
select is(
  tests.rounds(1), '1 passed 5, 1 repair 3, 1 rejected 2, 2 passed 2, 2 rejected 1', 'every round keeps its pieces'
);
select is(tests.rounds(2), '1 passed 4, 1 repair 2', 'an unfinished card keeps what still waits');
select is(tests.too_many(), 0, 'no color was inspected more often than it was sewn');
select is(tests.deductions(), '1, 2', 'the deductions stay as they were');
select is(tests.at_finishing('late'), '11 0 2 9 t', 'finishing holds the same pieces, broken ones too');
select is(tests.batch('late'), '3 f', 'a voided handover takes the colors as well');

select tests.sign_in_as('no_role');
select tests.look(2, 'passed');
select is(tests.rounds(2), '1 passed 4, 1 repair 2, 2 passed 2', 'the rest of a card can still be inspected');
select public.void_inspection(id, 'Wrong card') from public.inspections
where sewing_card_id = tests.card(3) and voided_at is null;
select tests.look(3, 'passed 3', 'rejected 1');
select tests.break_piece(3, 'broken', 'rejected', 3);
select tests.sign_in_as('cashier_a');
select tests.fill('broken', jsonb_build_array(tests.uses('black', 2), tests.uses('white', 1)),
  jsonb_build_array(tests.colored('black', 2), tests.colored('white', 2)));
select is(tests.results('broken'), 'Belum dicatat Size a 4', 'pieces that fit no color stay without one');
select is(tests.rounds(3), '1 passed 3, 1 rejected 1, voided passed 4', 'and nothing about them changes');

select * from finish();
rollback;
