begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
\ir fixtures/store_sales.psql
select plan(35);

create function tests.close(name text, recorded bigint, counted bigint, note text default null) returns void language sql
as $$
  select public.close_drawer(
    tests.id('closing', name), tests.id('brand', 'a'), tests.id('location', 'a'), recorded, counted, note
  )
$$;
create function tests.preview() returns text language sql
as $$
  select concat_ws(' ', opening_amount, cash_sales, refunds, others, recorded_amount, transfers, qris)
  from public.preview_cash_closing(tests.id('brand', 'a'), tests.id('location', 'a'))
$$;
create function tests.closings(search text default '', statuses public.cash_closing_status[] default '{}', sort public.cash_closing_sort default 'oldest')
returns text[] language sql
as $$
  select array(
    select concat_ws(' ', recorded_amount, counted_amount, difference, status)
    from public.list_cash_closings(tests.id('brand', 'a'), search, '{}', '{}', statuses, null, null, sort)
  )
$$;
create function tests.waiting() returns integer language sql
as $$ select private.count_unclosed_drawers(tests.id('brand', 'a')) $$;
create function tests.turn_back_time(ago interval) returns void language sql security definer
as $$
  update public.cash_movements set created_at = created_at - ago, occurred_on = occurred_on - 1 where created_at >= now();
  update public.sales set created_at = created_at - ago where created_at = now();
  update public.sales_returns set created_at = created_at - ago where created_at = now();
  update public.cash_closings set created_at = created_at - ago where created_at >= now();
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select tests.sell('one', jsonb_build_array(tests.set_of(1)));
select tests.sell('two', jsonb_build_array(tests.set_of(1)), 'transfer');
select tests.sell('three', jsonb_build_array(tests.set_of(1)), 'qris');
select public.record_sales_return(
  tests.id('return', 'one'), tests.id('sale', 'one'),
  jsonb_build_array(jsonb_build_object('sale_item_id', tests.sold_item('one', 'black'), 'quantity', 1)), 'cash'
);
select is(tests.preview(), '0 200000 -100000 0 100000 200000 200000', 'the cashier sees what went through the drawer');
select is(tests.waiting(), 0, 'today''s drawer does not wait yet');
select tests.turn_back_time('2 days');
select is(tests.waiting(), 1, 'yesterday''s drawer waits to be closed');

select throws_ok($$ select tests.close('x', 90000, 90000) $$, 'CC001', null, 'the recorded amount has to be the current one');
select throws_ok($$ select tests.close('x', 100000, 95000) $$, 'CC002', null, 'a difference needs a note');
select throws_ok($$ select tests.close('x', 100000, 95000, ' ') $$, 'CC002', null, 'a real one');
select throws_ok($$ select tests.close('x', 100000, null) $$, 'CC002', null, 'the money has to be counted');
select lives_ok($$ select tests.close('short', 100000, 95000, ' Parking ') $$, 'the drawer is closed with a shortage');
select is(tests.balance('drawer'), 95000::bigint, 'the drawer holds what was counted');
select is(tests.waiting(), 0, 'the cashier is done');
select is(tests.closings(), '{"100000 95000 -5000 unchecked"}', 'and finds it in the list');
select results_eq(
  $$ select document_number like 'TK-%', account_name, opening_amount, cash_sales, refunds, recorded_amount, transfers, qris, note, can_check, can_void
     from public.get_cash_closing(tests.id('closing', 'short')) $$,
  $$ values (true, 'Drawer', 0::bigint, 200000::bigint, -100000::bigint, 100000::bigint, 200000::bigint, 200000::bigint, 'Parking', false, true) $$,
  'with everything that led to it'
);
select throws_ok($$ select public.check_cash_closing(tests.id('closing', 'short')) $$, '42501', null, 'a cashier does not check their own difference');
select tests.turn_back_time('1 day');

select tests.sign_in_as('admin_a');
select tests.sign_in_as('owner');
select lives_ok($$ select public.check_cash_closing(tests.id('closing', 'short')) $$, 'who checks it');
select throws_ok($$ select public.check_cash_closing(tests.id('closing', 'short')) $$, 'CC004', null, 'once');
select is((select checked_by_name from public.get_cash_closing(tests.id('closing', 'short'))), 'owner', 'by name');

select tests.sign_in_as('cashier_a');
select is(tests.preview(), '95000 0 0 0 95000 0 0', 'the next day starts with what was left');
select tests.sell('four', jsonb_build_array(tests.line('single_piece', 50000, tests.piece('black', 1))));
select is(tests.preview(), '95000 50000 0 0 145000 0 0', 'and counts from there');
select lives_ok($$ select tests.close('even', 145000, 145000) $$, 'an even drawer needs no note');
select is(tests.balance('drawer'), 145000::bigint, 'and moves no money');
select is(cardinality(tests.closings('', '{even}')), 1, 'found by result');
select is((tests.closings('', '{}', 'difference'))[1], '100000 95000 -5000 checked', 'the largest difference first');
select is(cardinality(tests.closings('parking')), 1, 'by note');
select is(cardinality(tests.closings('cashier_a')), 2, 'by who closed it');
select throws_ok($$ select public.void_cash_closing(tests.id('closing', 'short'), 'No') $$, 'CC003', null, 'only the last closing is voided');
select lives_ok($$ select public.void_cash_closing(tests.id('closing', 'even'), 'Counted wrong') $$, 'the last one is');
select is(tests.closings('', '{voided}'), '{"145000 145000 0 voided"}', 'and can still be found');
select lives_ok($$ select tests.close('again', 145000, 150000, 'Found it') $$, 'the drawer is closed again');
select lives_ok($$ select public.void_cash_closing(tests.id('closing', 'again'), 'Counted wrong') $$, 'and voided again');
select is(tests.balance('drawer'), 145000::bigint, 'with its difference');

select tests.sign_in_as('finance_a_b');
select is(cardinality(tests.closings()), 1, 'finance reads closings');
select results_eq(
  $$ select distinct source_type::text, record_id, description from public.list_cash_movements(tests.id('brand', 'a'), 'parking')
     union
     select distinct source_type::text, record_id, null from public.list_cash_movements(tests.id('brand', 'a'))
     where source_type in ('sale', 'sales_return') and record_id in (tests.id('sale', 'one'), tests.id('return', 'one'))
     order by 1 $$,
  $$ select 'cash_closing', tests.id('closing', 'short'), location.name || ' · Parking' from public.locations as location where location.id = tests.id('location', 'a')
     union all select 'sale', tests.id('sale', 'one'), null
     union all select 'sales_return', tests.id('return', 'one'), null $$,
  'the cash book opens each of them'
);
select throws_ok($$ select tests.close('x', 145000, 145000) $$, '42501', null, 'but closes no drawer');
select tests.sign_in_as('sender');
select is_empty($$ select id from public.cash_closings $$, 'the warehouse reads none');
select tests.sign_in_as('admin_b');
select is_empty($$ select id from public.get_cash_closing(tests.id('closing', 'short')) $$, 'nor does another brand');

select * from finish();
rollback;
