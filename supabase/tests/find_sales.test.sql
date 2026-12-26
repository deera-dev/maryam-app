begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
\ir fixtures/store_sales.psql
select plan(14);

create function tests.found(search text) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', records.kind, records.state)
    from public.search_everything(tests.id('brand', 'a'), found.search) as records
    where records.kind in ('sale', 'sales_return', 'cash_closing')
    order by 1
  )
$$;
create function tests.waits_for(kind text) returns integer language sql
as $$ select amount from public.my_waiting_work(tests.id('brand', 'a')) as work where work.kind::text = waits_for.kind $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select tests.sell('one', jsonb_build_array(tests.set_of(1)));
select public.record_sales_return(
  tests.id('return', 'one'), tests.id('sale', 'one'),
  jsonb_build_array(jsonb_build_object('sale_item_id', tests.sold_item('one', 'black'), 'quantity', 1)), 'cash'
);
select is(tests.waits_for('unclosed_drawer'), null, 'today''s drawer does not wait yet');
reset role;
update public.cash_movements set occurred_on = occurred_on - 1;
select tests.sign_in_as('cashier_a');
select is(tests.waits_for('unclosed_drawer'), 1, 'yesterday''s drawer waits for its cashier');
select public.close_drawer(
  tests.id('closing', 'short'), tests.id('brand', 'a'), tests.id('location', 'a'), 100000, 95000, 'Parking'
);
select is(tests.waits_for('unclosed_drawer'), null, 'until it is closed');
select is(tests.waits_for('cash_difference'), null, 'the difference does not wait for the cashier');

select is(
  tests.found((select document_number from public.get_sale(tests.id('sale', 'one')))),
  '{sale in_use,sales_return in_use}', 'a sale is found by its number, with its return'
);
select is(
  tests.found((select document_number from public.get_sales_return(tests.id('return', 'one')))),
  '{sales_return in_use}', 'a return too'
);
select is(
  tests.found((select document_number from public.get_cash_closing(tests.id('closing', 'short')))),
  '{cash_closing in_use}', 'and a closing'
);

select tests.sign_in_as('owner');
select is(tests.waits_for('cash_difference'), 1, 'the difference waits for the owner');
select is(tests.waits_for('unclosed_drawer'), null, 'who closes no drawer');
select public.check_cash_closing(tests.id('closing', 'short'));
select is(tests.waits_for('cash_difference'), null, 'until it is checked');
select public.void_cash_closing(tests.id('closing', 'short'), 'Example');
select is(tests.found('TK-'), '{cash_closing voided}', 'a voided closing is still found');

select tests.sign_in_as('finance_a_b');
select is(tests.found('TK-'), '{cash_closing voided}', 'also by finance');
select tests.sign_in_as('sender');
select is(tests.found('ST-'), '{}', 'the warehouse finds no sales');
select is(tests.waits_for('cash_difference'), null, 'and nothing waits for it');

select * from finish();
rollback;
