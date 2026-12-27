begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(72);

create function tests.split(usages jsonb) returns table (lot text, quantity numeric, missing numeric) language sql
as $$
  select lot.value ->> 'code', (lot.value ->> 'quantity')::numeric, (colorway.value ->> 'missing')::numeric
  from public.preview_cutting(tests.id('brand', 'a'), usages) as preview
  cross join jsonb_array_elements(preview.colorways) as colorway (value)
  cross join jsonb_array_elements(colorway.value -> 'lots') as lot (value)
$$;
create function tests.models(
  search text default '', only_cutter_ids uuid[] default '{}', only_fabric_ids uuid[] default '{}',
  only_size_ids uuid[] default '{}', only_statuses public.product_model_status[] default '{}',
  cut_from date default null, cut_until date default null, sort public.product_model_sort default 'newest'
) returns text[] language sql
as $$
  select array(select code from public.list_product_models(
    tests.id('brand', 'a'), search, only_cutter_ids, only_fabric_ids, only_size_ids, only_statuses, cut_from, cut_until, sort
  ))
$$;
create function tests.age(model text, age interval) returns void language sql security definer
as $$ update public.product_models set created_at = created_at - age where id = tests.id('model', model) $$;
create function tests.close_year() returns void language sql security definer
as $$
  update public.fiscal_periods set ends_on = tests.today(), name = '2001' where brand_id = tests.id('brand', 'a')
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select results_eq(
  $$ select * from tests.split(jsonb_build_array(tests.uses('black', 14))) $$,
  $$ values ('black-old', 10::numeric, 0::numeric), ('black-new', 4, 0) $$, 'the oldest lot goes first, the next one adds the rest'
);
select results_eq(
  $$ select * from tests.split(jsonb_build_array(tests.uses('black', 9.144, 'meter'))) $$,
  $$ values ('black-old', 10::numeric, 0::numeric), ('black-new', 0, 0) $$, 'meters are turned into yards'
);
select results_eq(
  $$ select * from tests.split(jsonb_build_array(tests.uses('black', 20))) $$,
  $$ values ('black-old', 10::numeric, 2::numeric), ('black-new', 8, 2) $$, 'what is missing is known'
);
select results_eq(
  $$ select * from tests.split(jsonb_build_array(tests.takes('black', '{"black-new":5}'))) $$,
  $$ values ('black-old', 0::numeric, 0::numeric), ('black-new', 5, 0) $$, 'a lot can be chosen by hand'
);
select results_eq(
  $$ select fabric_id, fabric_short_code, code from public.preview_cutting(
       tests.id('brand', 'a'),
       jsonb_build_array(tests.uses('lace', 6, 'panel'), tests.uses('lining', 5), tests.uses('black', 3), tests.uses('white', 3)),
       tests.id('cutter', 'wawan')
     ) $$,
  $$ values (tests.id('fabric', 'wolfis'), 'WLF', 'W-001-WLF') $$, 'the fabric used most is the main one, and panels come after yards'
);
select results_eq(
  $$ select fabric_id, fabric_short_code, code from public.preview_cutting(
       tests.id('brand', 'a'), jsonb_build_array(tests.uses('lining', 5), tests.uses('black', 3)),
       tests.id('cutter', 'rudi'), tests.id('fabric', 'wolfis'), ' vcs '
     ) $$,
  $$ values (tests.id('fabric', 'wolfis'), 'VCS', 'R-001-VCS') $$, 'both can be chosen by hand'
);
select results_eq(
  $$ select fabric_id, colorways::text from public.preview_cutting(tests.id('brand', 'a'), '[]') $$,
  $$ values (null::uuid, '[]') $$, 'an empty form has no main fabric'
);

select is(
  tests.cut(
    'first',
    jsonb_build_array(tests.uses('black', 14), tests.uses('white', 6), tests.uses('lining', 8)),
    jsonb_build_array(tests.pieces('black', 7), tests.pieces('black', 3, 'large'), tests.pieces('white', 5))
  ),
  'W-001-WLF', 'a cut gets its model code'
);
select is(tests.left_over('black-old', 'black-new', 'white', 'lining'), '{0,4,6,32}', 'the lots go down');
select results_eq(
  $$ select remaining from public.get_fabric_stock(tests.id('fabric', 'wolfis')) $$, $$ values (4.00), (6.00) $$,
  'and so does what is left per color'
);
select results_eq(
  $$ select code, cutter_name, main_fabric_name, pieces, note, can_void, own_void_until is not null, period_name
     from public.get_product_model(tests.id('model', 'first')) $$,
  $$ values ('W-001-WLF', 'Wawan', 'MJF 256 Wolfis', 15, 'First note', true, true, to_char(tests.today(), 'YYYY')) $$,
  'the model tells how it was cut'
);
select results_eq(
  $$ select cut ->> 'name', (cut ->> 'quantity')::integer, cut -> 'sizes' -> 0 ->> 'name', jsonb_array_length(cut -> 'sizes')
     from public.get_product_model(tests.id('model', 'first')), jsonb_array_elements(results) as cut $$,
  $$ values ('1 · Black', 10, 'Size a', 2), ('2 · White', 5, 'Size a', 1) $$, 'with the pieces per color and size'
);
select results_eq(
  $$ select line ->> 'code', (line ->> 'quantity')::numeric, line ->> 'unit_price', line ->> 'total_price'
     from public.get_product_model(tests.id('model', 'first')), jsonb_array_elements(usages) as line $$,
  $$ values ('black-new', 4.00, null::text, null::text), ('black-old', 10.00, null, null), ('white', 6.00, null, null), ('lining', 8.00, null, null) $$,
  'and the lots, main fabric first, without prices'
);
select is(
  (select unit_cost from public.list_product_models(tests.id('brand', 'a'))), null, 'nor does the list show a cost'
);
select tests.sign_in_as('owner');
select results_eq(
  $$ select color_name, lowest_price, highest_price from public.get_fabric_stock(tests.id('fabric', 'wolfis')) $$,
  $$ values ('Black', 22000::bigint, 22000::bigint), ('White', 20000::bigint, 20000::bigint) $$,
  'a lot that is used up no longer counts in the price of a color'
);
select tests.sign_in_as('no_role');
select is_empty($$ select * from public.get_fabric_capital(tests.id('brand', 'a')) $$, 'the capital stays hidden too');

select is(
  tests.cut('second', jsonb_build_array(tests.takes('black', '{"black-new":1}')), jsonb_build_array(tests.pieces('black', 1))),
  'W-002-WLF', 'numbers go up per cutter'
);
select is(
  tests.cut(
    'other', jsonb_build_array(tests.uses('lace', 2, 'panel')), jsonb_build_array(tests.pieces('lace', 2)),
    'rudi', 'lace', 'ren', tests.today() - 1
  ),
  'R-001-REN', 'another cutter has numbers of their own, and a short code can be typed'
);
select throws_ok(
  $$ select tests.cut('second', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1))) $$,
  '23505', null, 'pressing save twice records one cut'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('black', 3.01)), jsonb_build_array(tests.pieces('black', 1))) $$,
  'CT003', null, 'more than what is left is refused'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.takes('black', '{"black-new":4}')), jsonb_build_array(tests.pieces('black', 1))) $$,
  'CT003', null, 'also from a chosen lot'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.takes('black', '{"black-old":1}')), jsonb_build_array(tests.pieces('black', 1))) $$,
  'CT003', null, 'and from a lot that is used up'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.takes('black', '{"white":1}')), jsonb_build_array(tests.pieces('black', 1))) $$,
  'CT003', null, 'or a lot of another color'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('white', 0)), jsonb_build_array(tests.pieces('white', 1))) $$,
  'CT003', null, 'nothing is no usage'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.takes('white', '{"white":-1}')), jsonb_build_array(tests.pieces('white', 1))) $$,
  'CT003', null, 'nor is less than nothing'
);
select throws_ok($$ select tests.cut('x', '[]', '[]') $$, 'CT003', null, 'a cut needs fabric');
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1)), cut_on => tests.today() + 1) $$,
  'CT002', null, 'a cut cannot be in the future'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('white', 1, 'panel')), jsonb_build_array(tests.pieces('white', 1))) $$,
  'FB003', null, 'yards are not counted in panels'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('lining', 1), tests.uses('white', 1)), jsonb_build_array(tests.pieces('lining', 1))) $$,
  'CT004', null, 'the pieces come in the colors of the main fabric'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('black', 1), tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1))) $$,
  'CT004', null, 'each of them'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('lining', 1)), jsonb_build_array(tests.pieces('lining', 1))) $$,
  'CT004', null, 'and the main fabric is one that was used'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 0))) $$,
  '23514', null, 'an amount of pieces is more than nothing'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('b', 1)), jsonb_build_array(tests.pieces('b', 1))) $$,
  '42501', null, 'fabric of another brand is refused'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1)), 'b') $$,
  '42501', null, 'so is a cutter of another brand'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1, 'b'))) $$,
  '23503', null, 'and a size of another brand'
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('b', 1)), jsonb_build_array(tests.pieces('b', 1)), 'b', 'b', brand => 'b') $$,
  '42501', null, 'the other brand itself is closed'
);
select is(tests.left_over('black-old', 'black-new', 'white', 'lining', 'lace'), '{0,3,6,32,4}', 'refused cuts take nothing');

select tests.age('first', '1 minute');
select is(tests.models(), '{W-002-WLF,W-001-WLF,R-001-REN}', 'the newest models come first');
select is(tests.models(sort => 'oldest'), '{R-001-REN,W-001-WLF,W-002-WLF}', 'or the oldest');
select is(tests.models(sort => 'code'), '{R-001-REN,W-001-WLF,W-002-WLF}', 'or by code');
select is(tests.models(sort => 'pieces'), '{W-001-WLF,R-001-REN,W-002-WLF}', 'or the most pieces');
select is(tests.models('w-00'), '{W-002-WLF,W-001-WLF}', 'codes can be searched');
select is(tests.models(only_cutter_ids => array[tests.id('cutter', 'rudi')]), '{R-001-REN}', 'and narrowed to a cutter');
select is(tests.models(only_fabric_ids => array[tests.id('fabric', 'lace')]), '{R-001-REN}', 'to a main fabric');
select is(tests.models(only_size_ids => array[tests.id('size', 'large')]), '{W-001-WLF}', 'to a size');
select is(tests.models(cut_from => tests.today()), '{W-002-WLF,W-001-WLF}', 'to cuts since a day');
select is(tests.models(cut_until => tests.today() - 1), '{R-001-REN}', 'or until a day');
select results_eq(
  $$ select code from public.list_product_models(tests.id('brand', 'a'), page_size => 1, after_id => tests.id('model', 'second')) $$,
  $$ values ('W-001-WLF') $$, 'the next page goes on after the last row'
);
select throws_ok(
  $$ select public.set_product_model_archived(tests.id('model', 'other'), true) $$, '42501', null, 'cutting staff do not archive models'
);

select tests.sign_in_as('cashier_b');
select throws_ok(
  $$ select public.void_cutting(tests.id('model', 'second'), 'Mine') $$, '42501', null, 'a colleague needs the permission to void a cut'
);
select tests.sign_in_as('cashier_a');
select isnt_empty('select code from public.product_models', 'everyone in the brand knows the codes');
select is_empty('select id from public.fabric_usages', 'but not the fabric behind them');
select throws_ok(
  $$ select * from public.get_product_model(tests.id('model', 'first')) $$, '42501', null, 'a cashier does not open the cut'
);
select tests.sign_in_as('admin_c');
select is_empty('select code from public.product_models', 'another company sees nothing');

select tests.sign_in_as('owner');
select results_eq(
  $$ select unit_cost from public.list_product_models(tests.id('brand', 'a'), 'W-001') $$,
  $$ values (round((10 * 20000 + 4 * 22000 + 6 * 20000 + 8 * 10000) / 15.0)::bigint) $$, 'the owner sees the fabric cost per piece'
);
select results_eq(
  $$ select (line ->> 'total_price')::bigint from public.get_product_model(tests.id('model', 'first')), jsonb_array_elements(usages) as line $$,
  $$ values (88000::bigint), (200000), (120000), (80000) $$, 'down to each lot'
);
select results_eq(
  $$ select used from public.get_fabric_capital(tests.id('brand', 'a')) $$,
  $$ values (610000::bigint) $$, 'and how much of the capital is used'
);
select throws_ok(
  $$ select public.void_purchase(tests.id('purchase', 'old'), 'Wrong') $$, 'PC004', null, 'a purchase that was cut from cannot be voided'
);
select throws_ok(
  $$ update public.cutters set initials = 'WW' where id = tests.id('cutter', 'wawan') $$, 'CT001', null, 'used initials stay as they are'
);
select public.set_product_model_archived(tests.id('model', 'other'), true);
select is(tests.models(only_statuses => '{archived}'), '{R-001-REN}', 'an archived model is found by its status');

select tests.sign_in_as('no_role');
select throws_ok(
  $$ select public.void_cutting(tests.id('model', 'first'), ' ') $$, 'PC003', null, 'voiding needs a reason'
);
select tests.age('second', '16 minutes');
select throws_ok(
  $$ select public.void_cutting(tests.id('model', 'second'), 'Late') $$, '42501', null, 'after fifteen minutes it takes the permission'
);
select public.void_cutting(tests.id('model', 'first'), 'Wrong color');
select is(tests.left_over('black-old', 'black-new', 'white', 'lining'), '{10,7,12,40}', 'voiding puts the fabric back');
select throws_ok(
  $$ select public.void_cutting(tests.id('model', 'first'), 'Again') $$, 'CT005', null, 'a cut is voided once'
);
select is(tests.models(only_statuses => '{voided}'), '{W-001-WLF}', 'and leaves the list');
select is(
  tests.cut('again', jsonb_build_array(tests.uses('white', 6)), jsonb_build_array(tests.pieces('white', 5))),
  'W-001-WLF', 'its number goes to the next cut'
);
select is(
  tests.cut('third', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1))),
  'W-003-WLF', 'and then the numbers go on'
);
select is(
  (select array_agg(source_table || ' ' || action::text order by id desc)
   from public.list_record_history('product_models', tests.id('model', 'again'))),
  '{"cutting_results create","fabric_usages create","product_models create"}', 'the history holds the whole cut'
);

select tests.age('again', '1 minute');
select tests.close_year();
select is(
  tests.cut('next_year', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1))),
  'W-001-WLF', 'after the year is closed the numbers start over'
);
select results_eq(
  $$ select code, period_label from public.list_product_models(tests.id('brand', 'a'), 'W-00', sort => 'code') $$,
  $$ values ('W-001-WLF', to_char(tests.today(), 'YY')), ('W-001-WLF', '01'), ('W-002-WLF', null), ('W-003-WLF', null) $$,
  'and only twin codes carry the year'
);

select tests.sign_in_as('no_role');
create temporary table left_over as
select lots.remaining from public.list_fabric_lots(tests.id('brand', 'a'), only_fabric_id => tests.id('fabric', 'wolfis')) as lots
where lots.code = 'white';
select tests.cut(
  'last', jsonb_build_array(tests.uses('white', (select remaining from left_over))), jsonb_build_array(tests.pieces('white', 1))
);
select throws_ok(
  $$ select tests.cut('x', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1))) $$,
  'CT003', null, 'a color that has run out completely says so too'
);
select is(
  (
    select (colorway.value ->> 'missing')::numeric
    from public.preview_cutting(tests.id('brand', 'a'), jsonb_build_array(tests.uses('white', 1))) as preview
    cross join jsonb_array_elements(preview.colorways) as colorway (value)
  ),
  1::numeric, 'and all of it is missing before saving'
);

select * from finish();
rollback;
