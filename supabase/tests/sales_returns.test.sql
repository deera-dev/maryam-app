begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
\ir fixtures/store_sales.psql
select plan(32);

create function tests.back(color text, quantity integer, sale text default 'one') returns jsonb language sql
as $$ select jsonb_build_object('sale_item_id', tests.sold_item(sale, color), 'quantity', quantity) $$;
create function tests.bring_back(name text, items jsonb, method public.payment_method default 'cash', sale text default 'one')
returns void language sql
as $$ select public.record_sales_return(tests.id('return', name), tests.id('sale', sale), items, method, ' Too long ') $$;
create function tests.returns(search text default '', statuses public.transaction_status[] default '{}') returns text[] language sql
as $$
  select array(
    select concat_ws(' ', location_name, refund_method, pieces, total)
    from public.list_sales_returns(tests.id('brand', 'a'), search, '{}', '{}', statuses, sort => 'oldest')
  )
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select tests.sell('one', jsonb_build_array(tests.set_of(3, 33333)), 'cash', 10001);
select tests.sell('other', jsonb_build_array(tests.line('single_piece', 50000, tests.piece('black', 1))));
select is(tests.balance('drawer'), 239997::bigint, 'two sales are in the drawer');

select throws_ok($$ select tests.bring_back('x', '[]') $$, 'SR001', null, 'a return needs goods');
select throws_ok($$ select tests.bring_back('x', jsonb_build_array(tests.back('black', 0))) $$, 'SR001', null, 'more than zero');
select throws_ok($$ select tests.bring_back('x', jsonb_build_array(tests.back('black', 4))) $$, 'SR001', null, 'no more than were sold');
select throws_ok(
  $$ select tests.bring_back('x', jsonb_build_array(tests.back('black', 1, 'other'))) $$, 'SR001', null, 'of the same sale'
);
select throws_ok(
  $$ select tests.bring_back('x', jsonb_build_array(tests.back('black', 1)), 'qris') $$, '23514', null, 'money does not go back by QRIS'
);
select is(
  public.preview_sales_return(tests.id('sale', 'one'), jsonb_build_array(tests.back('black', 1))), 31666::bigint,
  'the refund is what was paid, after the discount'
);
select lives_ok($$ select tests.bring_back('first', jsonb_build_array(tests.back('black', 1))) $$, 'one comes back');
select is(tests.balance('drawer'), 208331::bigint, 'the money leaves the drawer');
select is(tests.on_hand('first', 'a'), '{"1 · Black Size a 3","1 · Black Large 2","2 · White Size a 1","2 · White Large 0"}', 'the goods are for sale again');
select is((select status::text from public.get_sale(tests.id('sale', 'one'))), 'returned', 'the sale says so');
select is(
  (select jsonb_array_length(returns) from public.get_sale(tests.id('sale', 'one'))), 1, 'and shows the return'
);
select throws_ok($$ select public.void_sale(tests.id('sale', 'one'), 'No') $$, 'SA009', null, 'a sale with a return stays');
select throws_ok($$ select tests.bring_back('x', jsonb_build_array(tests.back('black', 3))) $$, 'SR001', null, 'only two black ones are left to return');
select lives_ok(
  $$ select tests.bring_back('rest', jsonb_build_array(tests.back('black', 2), tests.back('white', 3)), 'transfer') $$, 'the rest comes back too'
);
select is(tests.balance('bank'), -158331::bigint, 'paid from the bank');
select is(
  (select sum(total)::bigint from public.sales_returns where sale_id = tests.id('sale', 'one')),
  (select total from public.sales where id = tests.id('sale', 'one')), 'a full return pays back exactly what was paid'
);
select is((select can_return from public.get_sale(tests.id('sale', 'one'))), false, 'nothing is left to return');
select is(tests.returns(), '{"Store a cash 1 31666","Store a transfer 5 158331"}', 'the store sees its returns');
select is(cardinality(tests.returns('ST-')), 2, 'by the number of the sale');
select is(cardinality(tests.returns('w-001')), 2, 'by code');
select results_eq(
  $$ select document_number like 'RT-%', sale_number like 'ST-%', refund_method::text, account_name, total, reason, can_void,
       (lines -> 0 ->> 'quantity')::integer, (lines -> 0 ->> 'code')
     from public.get_sales_return(tests.id('return', 'first')) $$,
  $$ values (true, true, 'cash', 'Drawer', 31666::bigint, 'Too long', true, 1, 'W-001-WLF') $$, 'its page shows it all'
);

select lives_ok($$ select public.void_sales_return(tests.id('return', 'first'), 'Mistake') $$, 'a fresh return is taken back');
select is(tests.balance('drawer'), 239997::bigint, 'with its money');
select throws_ok($$ select public.void_sales_return(tests.id('return', 'first'), 'Again') $$, 'SR002', null, 'once');
select is(cardinality(tests.returns('', '{voided}')), 1, 'it can still be found');
select tests.sell('more', jsonb_build_array(tests.line('single_piece', 1000, tests.piece('white', 4))));
select throws_ok(
  $$ select public.void_sales_return(tests.id('return', 'rest'), 'Late') $$, 'ST002', null, 'goods that were sold again do not go back'
);

select tests.sign_in_as('finance_a_b');
select is(cardinality(tests.returns()), 1, 'finance reads returns');
select throws_ok($$ select tests.bring_back('x', jsonb_build_array(tests.back('black', 1))) $$, '42501', null, 'but records none');
select tests.sign_in_as('sender');
select throws_ok($$ select tests.returns() $$, '42501', null, 'the warehouse reads none');
select tests.sign_in_as('admin_b');
select is_empty($$ select id from public.get_sales_return(tests.id('return', 'rest')) $$, 'another brand opens none');
select is_empty($$ select id from public.sales_return_items $$, 'nor their items');

select * from finish();
rollback;
