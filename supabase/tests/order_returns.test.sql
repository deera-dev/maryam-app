begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
\ir fixtures/orders.psql
select plan(56);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'order_return', 'RP');

create function tests.line(name text, color text, unit text default 'single_piece') returns uuid
language sql security definer
as $$
  select id from public.sales_order_items
  where sales_order_id = tests.id('order', name) and product_item_id = tests.item(color)
    and sales_order_items.unit = line.unit::public.sale_unit
$$;
create function tests.back(name text, color text, quantity integer) returns jsonb language sql
as $$ select jsonb_build_array(jsonb_build_object('sales_order_item_id', tests.line(name, color), 'quantity', quantity)) $$;
create function tests.take_back(
  return_name text, name text, items jsonb, refund_from text default null, location text default 'warehouse',
  reason text default 'Torn'
) returns void language sql
as $$
  select public.record_order_return(
    tests.id('return', return_name), tests.id('order', name), tests.id('location', location), items, reason,
    case when refund_from is not null then tests.id('account', refund_from) end
  )
$$;
create function tests.refunds() returns bigint language sql security definer
as $$
  select coalesce(sum(amount), 0)::bigint from public.cash_movements
  where cash_account_id = tests.id('account', 'bank') and source_type = 'order_refund'
$$;
create function tests.age_returns() returns void language sql security definer
as $$ update public.order_returns set created_at = created_at - interval '20 minutes' $$;
create function tests.sold() returns text language sql
as $$
  select concat_ws(' ', sum((amounts ->> 'quantity')::bigint), sum((amounts ->> 'amount')::bigint))
  from public.get_report(tests.id('brand', 'a'), 'sales', 'document')
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('sender');
select tests.open_stock('one', 'first', jsonb_build_array(tests.goods('black', 30), tests.goods('white', 30)));
select public.save_reseller(tests.id('reseller', 'sari'), tests.id('brand', 'a'), 'Sari', 'Makassar');
select public.save_reseller(tests.id('reseller', 'medan'), tests.id('brand', 'a'), 'Medan', 'Medan');
select tests.order_goods(
  'one', jsonb_build_array(tests.piece('black', 6), tests.piece('white', 4)), 920000, discount => 100000, shipping_fee => 20000
);
select throws_ok(
  $$ select tests.take_back('early', 'one', tests.back('one', 'black', 1)) $$, 'OR001', null, 'goods come back only after they left'
);
select public.send_sales_order(tests.id('order', 'one'));
select is(tests.black(), 24, 'six left');

select throws_ok($$ select tests.take_back('x', 'one', '[]') $$, 'SR001', null, 'a return needs goods');
select throws_ok(
  $$ select tests.take_back('x', 'one', tests.back('one', 'black', 7)) $$, 'SR001', null, 'not more than were sent'
);
select throws_ok(
  $$ select tests.take_back('x', 'one', tests.back('one', 'black', 0)) $$, 'SR001', null, 'at least one'
);
select throws_ok(
  $$ select tests.take_back('x', 'one', tests.back('one', 'black', 1), reason => ' ') $$, 'PC003', null, 'a return needs a reason'
);
select throws_ok(
  $$ select tests.take_back('x', 'one', tests.back('one', 'black', 1), location => 'fabric') $$, 'ST007', null,
  'to where finished goods are'
);
select results_eq(
  $$ select * from public.preview_order_return(tests.id('order', 'one'), tests.back('one', 'black', 2)) $$,
  $$ values (180000::bigint, 0::bigint) $$, 'the discount is shared by every piece, and nothing was paid yet'
);
select tests.take_back('first', 'one', tests.back('one', 'black', 2), refund_from => 'bank');
select is(tests.found('one'), 'sent unpaid 10 740000 0', 'the bill goes down');
select is(tests.black(), 26, 'and the goods are in stock again');
select is(tests.refunds(), 0::bigint, 'without money nothing is paid back');
select results_eq(
  $$ select document_number like 'RP-%', order_number like 'PS-%', customer_name, pieces, total, reason
     from public.list_order_returns(tests.id('brand', 'a')) $$,
  $$ values (true, true, 'Sari', 2, 180000::bigint, 'Torn') $$, 'the return is on the list'
);
select results_eq(
  $$ select returned_quantity, returned_price, can_return, can_void, can_take_back, jsonb_array_length(returns)
     from public.get_sales_order(tests.id('order', 'one')) $$,
  $$ values (2, 180000::bigint, true, false, false, 1) $$, 'and on the page of its order'
);
select is(
  (
    select array_agg(line ->> 'price' || ' ' || (item ->> 'quantity') || ' ' || (item ->> 'returned') order by item ->> 'color_name')
    from public.get_sales_order(tests.id('order', 'one')), jsonb_array_elements(lines) as line,
      jsonb_array_elements(line -> 'items') as item
  ),
  '{"100000 6 2","100000 4 0"}'::text[], 'which says how many came back'
);
select throws_ok(
  $$ select public.void_sales_order(tests.id('order', 'one'), 'No') $$, 'OR009', null, 'an order with a return stays'
);
select throws_ok(
  $$ select public.step_back_sales_order(tests.id('order', 'one'), 'No') $$, 'OR009', null, 'and stays sent'
);
select lives_ok($$ select public.receive_sales_order(tests.id('order', 'one')) $$, 'it can still be received');

select throws_ok($$ select tests.pay('too much', 'one', 740001) $$, 'OR006', null, 'the rest of the bill is what is left');
select tests.pay('all', 'one', 740000);
select is(tests.found('one'), 'received paid 10 740000 740000', 'the lower bill is paid');
select results_eq(
  $$ select * from public.preview_order_return(tests.id('order', 'one'), tests.back('one', 'white', 1)) $$,
  $$ values (90000::bigint, 90000::bigint) $$, 'now a return is money back'
);
select tests.take_back('second', 'one', tests.back('one', 'white', 1), refund_from => 'bank', location => 'second');
select is(tests.found('one'), 'received paid 10 650000 650000', 'what was paid too much is given back');
select is(tests.refunds(), -90000::bigint, 'from the cash account');
select results_eq(
  $$ select refunded, refund_account_name, location_name, can_void, lines -> 0 ->> 'amount'
     from public.get_order_return(tests.id('return', 'second')) $$,
  $$ select 90000::bigint, 'Bank', (select name from public.locations where id = tests.id('location', 'second')), true, '100000' $$,
  'the return says so'
);
select throws_ok(
  $$ select public.void_order_payment(tests.id('payment', 'all'), 'Wrong') $$, 'OR011', null,
  'a payment stays while part of it was given back'
);

select public.void_order_return(tests.id('return', 'second'), 'Not torn');
select is(tests.found('one'), 'received paid 10 740000 740000', 'voiding a return brings the bill and the money back');
select is(tests.refunds(), 0::bigint, 'into the cash account');
select is(
  (select sum(quantity)::integer from public.list_model_items(tests.id('model', 'first'), tests.id('location', 'second'))),
  0, 'and takes the goods out again'
);
select throws_ok(
  $$ select public.void_order_return(tests.id('return', 'second'), 'Again') $$, 'SR002', null, 'once'
);
select results_eq(
  $$ select refunded, refund_account_name, voided_at is not null from public.get_order_return(tests.id('return', 'second')) $$,
  $$ values (90000::bigint, 'Bank', true) $$, 'a void return still says what was given back'
);
select results_eq(
  $$ select total from public.list_order_returns(tests.id('brand', 'a'), only_statuses => '{voided}') $$,
  $$ values (90000::bigint) $$, 'void returns are listed when asked for'
);

select tests.take_back('third', 'one', tests.back('one', 'white', 3));
select is(tests.found('one'), 'received paid 10 470000 740000', 'the money may also stay with us');
select results_eq(
  $$ select unpaid, debt, credit from public.get_reseller_debt(tests.id('reseller', 'sari')) $$,
  $$ values (0::bigint, -270000::bigint, 270000::bigint) $$, 'as credit of the reseller'
);
select tests.order_goods('next', jsonb_build_array(tests.piece('black', 2)), 200000);
select is((select credit from public.get_sales_order(tests.id('order', 'next'))), 270000::bigint, 'the next order knows it');
select public.use_reseller_credit(tests.id('order', 'next'));
select is(tests.found('next'), 'new paid 2 200000 200000', 'and is paid with it');
select is(tests.found('one'), 'received paid 10 470000 540000', 'which leaves the rest');
select is(tests.cash(), 740000::bigint, 'without moving cash');
select is(
  (select payments -> 0 ->> 'credit_order_number' from public.get_sales_order(tests.id('order', 'next'))),
  (select document_number from public.get_sales_order(tests.id('order', 'one'))), 'the payment names the other order'
);
select throws_ok(
  $$ select public.use_reseller_credit(tests.id('order', 'next')) $$, 'OR013', null, 'a paid order needs no credit'
);
select public.void_sales_order(tests.id('order', 'next'), 'No');
select is(tests.found('one'), 'received paid 10 470000 740000', 'voiding the next order gives the credit back');
select throws_ok(
  $$ select public.record_order_refund(tests.id('payment', 'r'), tests.id('order', 'one'), tests.id('account', 'bank'), tests.today() + 1) $$,
  'WP002', null, 'money is not given back tomorrow'
);
select public.record_order_refund(tests.id('payment', 'r'), tests.id('order', 'one'), tests.id('account', 'bank'), tests.today());
select is(tests.found('one'), 'received paid 10 470000 470000', 'credit can be given back later');
select throws_ok(
  $$ select public.record_order_refund(gen_random_uuid(), tests.id('order', 'one'), tests.id('account', 'bank'), tests.today()) $$,
  'OR012', null, 'once'
);
select public.void_order_payment(tests.id('payment', 'r'), 'Wrong account');
select is(tests.refunds(), 0::bigint, 'and undone');

select tests.take_back(
  'rest', 'one', tests.back('one', 'black', 4) || tests.back('one', 'white', 1), refund_from => 'bank'
);
select is(tests.found('one'), 'received paid 10 20000 290000', 'everything back leaves only the shipping');
select is((select can_return from public.get_sales_order(tests.id('order', 'one'))), false, 'nothing is left to return');
select is(
  array(select kind::text || ' ' || title from public.search_everything(tests.id('brand', 'a'), 'RP-') order by 1),
  array['order_return Sari', 'order_return Sari', 'order_return Sari', 'order_return Sari'], 'the search finds returns'
);
select tests.age_returns();
select throws_ok(
  $$ select public.void_order_return(tests.id('return', 'rest'), 'Late') $$, '42501', null, 'after a while it takes a permission'
);

select tests.sign_in_as('admin_a');
select is(tests.sold(), '0 0', 'reports take returns off');
select results_eq(
  $$ select record_kind, day, (amounts ->> 'quantity')::integer, (amounts ->> 'amount')::bigint
     from public.get_report(tests.id('brand', 'a'), 'sales', 'document') where name in (
       select document_number from public.order_returns where id = tests.id('return', 'first')
     ) $$,
  $$ values ('order_return', ((now() - interval '20 minutes') at time zone 'Asia/Jakarta')::date, -2, -180000::bigint) $$,
  'on the day the goods came back'
);
select results_eq(
  $$ select distinct source_table from public.list_record_history('sales_orders', tests.id('order', 'one'))
     where source_table in ('order_returns', 'sales_order_payments') order by 1 $$,
  $$ values ('order_returns'), ('sales_order_payments') $$, 'the history of the order has its returns'
);

select tests.sign_in_as('cashier_a');
select throws_ok($$ select * from public.list_order_returns(tests.id('brand', 'a')) $$, '42501', null, 'a cashier sees no returns');
select throws_ok(
  $$ select public.record_order_refund(gen_random_uuid(), tests.id('order', 'one'), tests.id('account', 'bank'), tests.today()) $$,
  '42501', null, 'and gives no money back'
);
select is_empty(
  $$ select id from public.order_returns union all select id from public.order_return_items $$, 'nor sees their tables'
);
select tests.sign_in_as('admin_b');
select throws_ok($$ select * from public.get_order_return(tests.id('return', 'first')) $$, '42501', null, 'nor does another brand');
select throws_ok(
  $$ select * from public.preview_order_return(tests.id('order', 'one'), '[]') $$, '42501', null, 'which previews nothing'
);
select throws_ok(
  $$ select public.void_order_return(tests.id('return', 'first'), 'No') $$, '42501', null, 'and voids nothing'
);

select * from finish();
rollback;
