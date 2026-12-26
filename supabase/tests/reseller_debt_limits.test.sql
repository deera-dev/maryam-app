begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
\ir fixtures/orders.psql
select plan(24);

create function tests.debt(name text) returns text language sql
as $$
  select concat_ws(' ', debt_limit, debt_if_sent, is_over_limit, can_allow)
  from public.get_sales_order(tests.id('order', name))
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('sender');
select tests.open_stock('one', 'first', jsonb_build_array(tests.goods('black', 60), tests.goods('white', 30)));
select public.save_reseller(tests.id('reseller', 'sari'), tests.id('brand', 'a'), 'Sari', 'Makassar');
select tests.order_goods('first', jsonb_build_array(tests.piece('black', 4)), 400000);
select tests.order_goods('second', jsonb_build_array(tests.piece('black', 3)), 300000);
select is(tests.debt('first'), 'f f', 'without a limit nothing is counted');
select throws_ok(
  $$ select public.set_reseller_debt_limit(tests.id('reseller', 'sari'), 500000) $$, '42501', null,
  'distribution does not set a limit'
);

select tests.sign_in_as('admin_b');
select throws_ok(
  $$ select public.set_reseller_debt_limit(tests.id('reseller', 'sari'), 500000) $$, '42501', null, 'nor does another brand'
);
select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.set_reseller_debt_limit(tests.id('reseller', 'sari'), -1) $$, '23514', null, 'a limit is not negative'
);
select lives_ok($$ select public.set_reseller_debt_limit(tests.id('reseller', 'sari'), 500000) $$, 'an admin does');
select is(tests.debt('first'), '500000 400000 f f', 'the first order fits');
select is(tests.waiting() @> '{"over_limit_order 1"}', false, 'so nobody waits');

select tests.sign_in_as('sender');
select public.send_sales_order(tests.id('order', 'first'));
select results_eq(
  $$ select debt_limit, unpaid, debt, credit, can_change_limit from public.get_reseller_debt(tests.id('reseller', 'sari')) $$,
  $$ values (500000::bigint, 700000::bigint, 400000::bigint, 0::bigint, false) $$, 'what left counts as debt'
);
select is(tests.debt('second'), '500000 700000 t f', 'the second order is too much');
select throws_ok(
  $$ select public.send_sales_order(tests.id('order', 'second')) $$, 'OR010', null, 'so it does not leave'
);
select lives_ok($$ select public.pack_sales_order(tests.id('order', 'second')) $$, 'it can be packed already');
select throws_ok(
  $$ select public.allow_over_debt_limit(tests.id('order', 'second')) $$, '42501', null, 'distribution does not allow it'
);

select tests.sign_in_as('admin_a');
select is(tests.waiting() @> '{"over_limit_order 1"}', true, 'an admin sees it waiting');
select public.allow_over_debt_limit(tests.id('order', 'second'));
select is(tests.debt('second'), '500000 700000 f f', 'and allows it');
select is(tests.waiting() @> '{"over_limit_order 1"}', false, 'which is done then');

select tests.sign_in_as('sender');
select public.step_back_sales_order(tests.id('order', 'second'));
select tests.order_goods('second', jsonb_build_array(tests.piece('black', 5)), 500000);
select is(tests.debt('second'), '500000 900000 t f', 'a bigger order asks again');
select tests.order_goods('second', jsonb_build_array(tests.piece('black', 2)), 200000);
select is(tests.debt('second'), '500000 600000 f f', 'a smaller one does not');
select lives_ok($$ select public.send_sales_order(tests.id('order', 'second')) $$, 'and leaves');

select tests.order_goods('third', jsonb_build_array(tests.piece('black', 1)), 100000);
select is(tests.debt('third'), '500000 700000 t f', 'the next one is too much again');
select tests.pay('some', 'first', 200000);
select is(tests.debt('third'), '500000 500000 f f', 'until something is paid');
select tests.order_goods('fourth', jsonb_build_array(tests.piece('black', 9)), 900000, paid_into => 'bank');
select is(tests.debt('fourth'), '500000 400000 f f', 'a paid order adds no debt');
select tests.order_goods('online', jsonb_build_array(tests.piece('black', 9)), 900000, kind => 'online');
select is(tests.debt('online'), 'f f', 'and online buyers have no limit');

select tests.sign_in_as('cashier_a');
select throws_ok(
  $$ select * from public.get_reseller_debt(tests.id('reseller', 'sari')) $$, '42501', null, 'a cashier does not see debts'
);
select tests.sign_in_as('admin_a');
select public.set_reseller_debt_limit(tests.id('reseller', 'sari'));
select is(tests.debt('third'), 'f f', 'a limit can be taken away');

select * from finish();
rollback;
