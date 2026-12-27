begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(34);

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
create function tests.unfilled() returns text language sql
as $$
  select string_agg(concat_ws(' ', cut ->> 'code', cut ->> 'pieces', cut ->> 'is_handed_over',
    jsonb_array_length(cut -> 'combination_ids')), ', ')
  from jsonb_array_elements(public.list_unfilled_cuts(tests.id('brand', 'a')) -> 'cuts') as cut
$$;
create function tests.waiting() returns integer language sql
as $$
  select coalesce(sum(amount), 0)::integer from public.my_waiting_work(tests.id('brand', 'a')) where kind = 'unfilled_cut'
$$;
create function tests.inspect(place integer, passed integer) returns uuid language sql security definer
as $$
  with checked as (
    insert into public.inspections (brand_id, sewing_card_id, round, inspected_on)
    values (tests.id('brand', 'a'), tests.card(place), 1, tests.today()) returning id
  )
  insert into public.inspection_items (brand_id, inspection_id, sewing_card_item_id, outcome, quantity)
  select tests.id('brand', 'a'), checked.id, items.id, 'passed', inspect.passed
  from checked join public.sewing_card_items as items on items.sewing_card_id = tests.card(place)
  returning inspection_id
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
create function tests.fabric_cost(order_name text) returns bigint language sql security definer
as $$
  select sum(usages.quantity * lots.unit_price)::bigint
  from public.fabric_usages as usages join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
  where usages.product_model_id = tests.model_of(order_name)
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.save('one', combination => 'lining');
select tests.save('two', sizes => '{Size a,Large}');
select tests.save('three');
select tests.save('uncut');
select tests.bundles('one', '{Size a,Size a}', '{10,6}');
select tests.bundles('two', '{Size a,Size a,Large}', '{4,3,5}');
select tests.bundles('three', '{Size a}', '{6}');
select tests.cut('own', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 2)));
select is(tests.results('one'), 'Belum dicatat Size a 16', 'a cut made in Doubleco starts without a color');
select is(tests.waiting(), 0, 'sewing staff do not wait for fabric');
select throws_ok($$ select tests.unfilled() $$, '42501', null, 'only the fabric warehouse opens the list');
select throws_ok(
  $$ select tests.fill('one', jsonb_build_array(tests.uses('black', 5))) $$, '42501', null, 'only the fabric warehouse records it'
);

select tests.sign_in_as('cashier_a');
select is(
  tests.unfilled(), 'W-001-WLF 16 false 1, W-002-WLF 12 false 0, W-003-WLF 6 false 0',
  'cuts made in Doubleco wait for their fabric, cuts made here do not'
);
select is(tests.waiting(), 3, 'the warehouse sees how many wait');
select is(
  (select sum((stock ->> 'remaining')::numeric) from jsonb_array_elements(
    public.list_unfilled_cuts(tests.id('brand', 'a')) -> 'stock'
  ) as stock where stock ->> 'colorway_id' = tests.id('colorway', 'black')::text), 18.00,
  'the list tells what is left of every color'
);
select throws_ok(
  $$ select tests.fill('one', jsonb_build_array(tests.uses('black', 19))) $$, 'CT003', null, 'not more fabric than there is'
);
select throws_ok(
  $$ select tests.fill('one', jsonb_build_array(tests.uses('lining', 2))) $$, 'CT004', null, 'the main fabric is needed'
);
select is(tests.unfilled(), 'W-001-WLF 16 false 1, W-002-WLF 12 false 0, W-003-WLF 6 false 0', 'a refused save changes nothing');

select is(
  tests.fill('one', jsonb_build_array(tests.uses('black', 5), tests.uses('lining', 2))), 1, 'one color needs no pieces'
);
select is(tests.results('one'), 'Black Size a 16', 'every piece takes the only color');
select is(tests.card_colors(1), 'Black 10', 'and so do the sewing cards');
select is(tests.goods('one'), 'Black Size a', 'and the goods');
select is(tests.left_over('black-old', 'lining'), '{5.00,38.00}', 'the oldest fabric leaves the stock');
select throws_ok(
  $$ select tests.fill('one', jsonb_build_array(tests.uses('black', 1))) $$, 'CT009', null, 'fabric is recorded once'
);

select throws_ok(
  $$ select tests.fill('two', jsonb_build_array(tests.uses('black', 4), tests.uses('white', 2))) $$, 'CT010', null,
  'two colors need their pieces'
);
select throws_ok(
  $$ select tests.fill('two', jsonb_build_array(tests.uses('black', 4), tests.uses('white', 2)),
    jsonb_build_array(tests.colored('black', 8), tests.colored('white', 5))) $$, 'CT010', null,
  'the pieces add up to the cut'
);
select tests.fill('two', jsonb_build_array(tests.uses('black', 4), tests.uses('white', 2)),
  jsonb_build_array(tests.colored('black', 8), tests.colored('white', 4)));
select is(
  tests.results('two'), 'Black Large 3, Black Size a 5, White Large 2, White Size a 2', 'every size has its share of the colors'
);
select is(
  concat_ws(' | ', tests.card_colors(3), tests.card_colors(4), tests.card_colors(5)),
  'Black 3, White 1 | Black 2, White 1 | Black 3, White 2', 'the cards keep their pieces and take the colors'
);
select is(
  tests.goods('two'), 'Black Large, Black Size a, White Large, White Size a', 'the goods without a color are gone'
);

select tests.inspect(6, 6);
select throws_ok(
  $$ select tests.fill('three', jsonb_build_array(tests.uses('black', 2), tests.uses('white', 1))) $$, 'CT010', null,
  'inspected pieces still take their colors'
);
select tests.hand_over('three', 6);
select is(tests.unfilled(), 'W-003-WLF 6 true 0', 'the list tells which goods were handed over');
select tests.fill('three', jsonb_build_array(tests.uses('black', 2), tests.uses('white', 1)));
select is(tests.results('three'), 'Belum dicatat Size a 6', 'goods that were handed over stay without a color');
select is(tests.unfilled(), null, 'the fabric is recorded all the same');
select is(tests.waiting(), 0, 'nothing waits any more');
select is(
  tests.fabric_cost('three'), 62000::bigint, 'and it counts in the cost'
);
select ok(
  (select can_correct and not can_void from public.get_product_model(tests.model_of('three'))),
  'who recorded the fabric may correct it for a while'
);
select lives_ok($$ select public.correct_cutting(
  tests.model_of('three'), tests.today(), jsonb_build_array(tests.uses('black', 1), tests.uses('white', 1)),
  (select jsonb_agg(jsonb_build_object('colorway_id', line ->> 'id', 'size_id', tests.id('size', 'a'), 'quantity', 6))
    from jsonb_array_elements(public.get_cutting(tests.model_of('three')) -> 'results') as line), 'Typed wrong'
) $$, 'its yards can still be corrected');

select tests.sign_in_as('no_role');
select tests.bundles('one', '{Size a}', '{4}');
select is(tests.results('one'), 'Black Size a 20', 'later cards of one color take that color');
select tests.bundles('two', '{Large}', '{6}');
select is(
  tests.results('two'), 'Black Large 7, Black Size a 5, White Large 4, White Size a 2', 'later cards share the colors of the cut'
);

select tests.sign_in_as('cashier_a');
select is(
  (select string_agg(color ->> 'name', ', ') from public.list_fabrics(tests.id('brand', 'a')) as listed
    cross join jsonb_array_elements(listed.colors) as color where color ->> 'name' ilike '%Belum dicatat%'), null,
  'the fabric list leaves out the color nobody bought'
);

select tests.sign_in_as('admin_b');
select throws_ok($$ select tests.unfilled() $$, '42501', null, 'another brand does not see the cuts');
select throws_ok(
  $$ select public.record_cut_fabrics(tests.id('brand', 'b'), jsonb_build_array(jsonb_build_object(
    'product_model_id', tests.model_of('one'), 'usages', jsonb_build_array(tests.uses('b', 1))
  ))) $$, '42501', null, 'another brand does not fill them'
);

select * from finish();
rollback;
