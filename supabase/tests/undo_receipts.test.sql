begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(30);

insert into public.document_prefixes (brand_id, document_type, prefix) values (tests.id('brand', 'a'), 'delivery_note', 'SJ');
insert into public.staff_locations (company_id, staff_id, brand_id, location_id) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), tests.id('location', 'a'));

create function tests.item(color text) returns uuid language sql security definer
as $$
  select id from public.product_items
  where product_model_id = tests.id('model', 'first') and size_id = tests.id('size', 'a')
    and fabric_colorway_id = tests.id('colorway', color)
$$;
create function tests.line(color text, quantity integer, reason text default null) returns jsonb language sql
as $$ select jsonb_build_object('product_item_id', tests.item(color), 'quantity', quantity, 'reason', reason) $$;
create function tests.black(location text) returns integer language sql
as $$
  select quantity from public.list_model_items(tests.id('model', 'first'), tests.id('location', location))
  where id = tests.item('black')
$$;
create function tests.opened() returns text language sql
as $$
  select concat_ws(' ', status, 'receive ' || can_receive, 'undo ' || can_undo_receipt, own_undo_until is not null)
  from public.get_delivery_note(tests.id('delivery', 'one'))
$$;
create function tests.undo() returns void language sql
as $$ select public.undo_goods_receipt(tests.id('delivery', 'one'), 'Miscounted') $$;
create function tests.age_receipt() returns void language sql security definer
as $$ update public.delivery_notes set received_at = received_at - interval '20 minutes' $$;
create function tests.old_stock() returns text language sql
as $$ select concat_ws(' ', quantity, set_count) from public.get_product_stock(tests.id('model', 'old')) $$;
create function tests.correct_old(number integer, cutter text default 'wawan', cut_on date default tests.today() - 40, model text default 'old')
returns void language sql
as $$
  select public.correct_past_model(
    tests.id('model', model), tests.id('cutter', cutter), number, tests.id('fabric', 'wolfis'), cut_on, ' Corrected '
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('sender');
select tests.open_stock('one', 'first', jsonb_build_array(tests.goods('black', 10), tests.goods('white', 8)));
select public.send_goods(
  tests.id('delivery', 'one'), tests.id('brand', 'a'), tests.id('location', 'warehouse'), tests.id('location', 'a'),
  jsonb_build_array(tests.line('black', 5), tests.line('white', 4)), null
);
select throws_ok($$ select tests.undo() $$, 'DN005', null, 'goods on their way have no receipt to undo');

select tests.sign_in_as('cashier_a');
select public.receive_goods(tests.id('delivery', 'one'), jsonb_build_array(tests.line('black', 3, 'lost'), tests.line('white', 4)));
select is(tests.opened(), 'difference receive false undo true t', 'who just received can undo it');
select tests.sign_in_as('sender');
select is(tests.opened(), 'difference receive false undo false f', 'the sender cannot');
select throws_ok($$ select tests.undo() $$, '42501', null, 'not even by asking the server');
select tests.sign_in_as('admin_a');
select public.settle_delivery_difference(tests.id('delivery', 'one'), tests.item('black'), 'back_at_sender');
select is(tests.black('warehouse') || ' ' || tests.black('a'), '7 3', 'the difference went back to the sender');

select tests.sign_in_as('cashier_a');
select throws_ok(
  $$ select public.undo_goods_receipt(tests.id('delivery', 'one'), ' ') $$, 'PC003', null, 'undoing needs a reason'
);
select lives_ok($$ select tests.undo() $$, 'the receipt is undone');
select is(tests.black('warehouse') || ' ' || tests.black('a'), '5 0', 'with the settled difference');
select is(tests.opened(), 'sent receive true undo false f', 'so the goods are on their way again');
select results_eq(
  $$ select item ->> 'received', item ->> 'reason', item ->> 'settlement'
     from public.get_delivery_note(tests.id('delivery', 'one')) as delivery
     cross join jsonb_array_elements(delivery.models) as model cross join jsonb_array_elements(model -> 'items') as item $$,
  $$ values (null::text, null::text, null::text), (null, null, null) $$, 'and nothing of the count is left'
);
select lives_ok(
  $$ select public.receive_goods(tests.id('delivery', 'one'), jsonb_build_array(tests.line('black', 5), tests.line('white', 4))) $$,
  'they are received again'
);
select is(tests.black('a'), 5, 'with the right count');
select tests.age_receipt();
select is(tests.opened(), 'received receive false undo false f', 'after a while the cashier cannot undo it');
select throws_ok($$ select tests.undo() $$, '42501', null, 'only who may void');
select tests.sign_in_as('owner');
select public.send_goods(
  tests.id('delivery', 'two'), tests.id('brand', 'a'), tests.id('location', 'a'), tests.id('location', 'warehouse'),
  jsonb_build_array(tests.line('black', 1)), null
);
select throws_ok($$ select tests.undo() $$, 'ST002', null, 'goods that already left the store keep the receipt');

select public.record_past_model(
  tests.id('model', 'old'), tests.id('brand', 'a'), tests.id('cutter', 'wawan'), 90, tests.id('fabric', 'wolfis'), tests.today() - 30
);
select tests.open_stock('good', 'old', jsonb_build_array(tests.goods('black', 6, kind => 'color')));
select tests.open_stock('wrong', 'old', jsonb_build_array(tests.goods('white', 6, kind => 'color')), 'second');
select is(tests.old_stock(), '12 0', 'a wrong color breaks the sets');
select public.void_opening_stock(tests.id('opening', 'wrong'), 'Wrong color');
select is(tests.old_stock(), '6 6', 'and is gone after voiding');
select is((select count(*) from public.list_model_items(tests.id('model', 'old'))), 1::bigint, 'nobody has to count it');
select tests.open_stock('later', 'old', jsonb_build_array(tests.goods('white', 2, kind => 'color')), 'second');
select is((select count(*) from public.list_model_items(tests.id('model', 'old'))), 2::bigint, 'until it is really there');

select lives_ok($$ select tests.correct_old(91) $$, 'the number of an old code can be corrected');
select results_eq(
  $$ select code, cut_on, note from public.get_product_model(tests.id('model', 'old')) $$,
  $$ values ('W-091-WLF', tests.today() - 40, 'Corrected') $$, 'with its day and note'
);
select is(tests.old_stock(), '8 0', 'its stock stays');
select throws_ok($$ select tests.correct_old(1) $$, '23505', null, 'a number is used once');
select throws_ok($$ select tests.correct_old(0) $$, '23514', null, 'and starts at one');
select throws_ok($$ select tests.correct_old(92, 'b') $$, '42501', null, 'by a cutter of this brand');
select throws_ok($$ select tests.correct_old(92, cut_on => tests.today() + 1) $$, 'CT002', null, 'not in the future');
select throws_ok($$ select tests.correct_old(92, model => 'first') $$, 'CT013', null, 'a code with a cut is corrected there');
select public.void_opening_stock(tests.id('opening', 'good'), 'Again');
select public.void_opening_stock(tests.id('opening', 'later'), 'Again');
select public.void_cutting(tests.id('model', 'old'), 'Not ours');
select throws_ok($$ select tests.correct_old(93) $$, 'CT005', null, 'a voided code stays as it is');
select tests.sign_in_as('sender');
select throws_ok($$ select tests.correct_old(94) $$, '42501', null, 'the warehouse changes no codes');
select throws_ok(
  $$ select public.undo_goods_receipt(tests.id('delivery', 'unknown'), 'x') $$, '42501', null, 'an unknown delivery stays closed'
);

select * from finish();
rollback;
