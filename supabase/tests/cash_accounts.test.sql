begin;
\ir fixtures/two_brands.psql
select plan(20);

insert into public.cash_accounts (id, brand_id, name, kind, location_id, created_at, archived_at) values
  (tests.id('cash', 'drawer'), tests.id('brand', 'a'), 'Drawer', 'cash_drawer', tests.id('location', 'a'), now(), null),
  (tests.id('cash', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account', null, now() + interval '1 hour', null),
  (tests.id('cash', 'old'), tests.id('brand', 'a'), 'Old bank', 'bank_account', null, now(), now()),
  (tests.id('cash', 'b'), tests.id('brand', 'b'), 'Bank b', 'bank_account', null, now(), null);
insert into public.cash_movements (brand_id, cash_account_id, amount, occurred_on, document_number, source_type, source_id) values
  (tests.id('brand', 'a'), tests.id('cash', 'bank'), 500, '2026-12-01', 'BL-1', 'purchase', gen_random_uuid()),
  (tests.id('brand', 'a'), tests.id('cash', 'bank'), -120, '2026-12-01', 'BL-2', 'purchase', gen_random_uuid());

create function tests.account_names(search text default '', only_kinds public.cash_account_kind[] default '{}', only_statuses public.master_status[] default '{}', sort public.cash_account_sort default 'name')
returns text[] language sql
as $$ select array(select name from public.list_cash_accounts(tests.id('brand', 'a'), search, only_kinds, only_statuses, sort)) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select is(tests.account_names(), '{Bank,Drawer}', 'archived accounts stay out unless asked for');
select is(tests.account_names(only_statuses => '{archived}'), '{Old bank}', 'archived accounts can be asked for');
select is(tests.account_names(only_kinds => '{cash_drawer}'), '{Drawer}', 'accounts can be narrowed to a kind');
select is(tests.account_names(search => 'ban'), '{Bank}', 'accounts can be searched by name');
select is(tests.account_names(sort => 'newest'), '{Bank,Drawer}', 'the newest can come first');
select results_eq(
  $$ select name, location_name from public.list_cash_accounts(tests.id('brand', 'a'), after_id => tests.id('cash', 'bank')) $$,
  $$ values ('Drawer', 'Store a') $$, 'the next page goes on after the last row, with the store of a drawer'
);
select is_empty($$ select * from public.list_cash_accounts(tests.id('brand', 'b')) $$, 'accounts of another brand stay hidden');
select is((select balance from public.list_cash_accounts(tests.id('brand', 'a'), 'bank')), null, 'an admin does not see the balance');
select is_empty('select id from public.cash_movements', 'nor the cash that came in and went out');
select lives_ok(
  $$ select public.save_cash_account(tests.id('cash', 'new'), tests.id('brand', 'a'), ' Second ', 'bank_account', tests.id('location', 'a')) $$,
  'an admin adds an account'
);
select results_eq(
  $$ select name, location_id from public.cash_accounts where id = tests.id('cash', 'new') $$,
  $$ values ('Second', null::uuid) $$, 'a bank account belongs to no store'
);
select lives_ok($$ select public.set_cash_account_archived(tests.id('cash', 'new'), true) $$, 'an admin archives an account');
select throws_ok(
  $$ select public.save_cash_account(gen_random_uuid(), tests.id('brand', 'a'), 'New', 'cash_drawer', tests.id('location', 'b')) $$,
  '23503', null, 'a drawer cannot stand in a store of another brand'
);
select throws_ok(
  $$ select public.save_cash_account(gen_random_uuid(), tests.id('brand', 'b'), 'New', 'bank_account') $$,
  '42501', null, 'nobody adds accounts to another brand'
);

select tests.sign_in_as('finance_a_b');
select is(
  (select balance from public.list_cash_accounts(tests.id('brand', 'a'), 'bank')), 380::bigint, 'the balance is the sum of its movements'
);
select throws_ok(
  $$ select public.save_cash_account(gen_random_uuid(), tests.id('brand', 'a'), 'New', 'bank_account') $$,
  '42501', null, 'finance cannot add accounts'
);
select throws_ok(
  $$ select public.set_cash_account_archived(tests.id('cash', 'bank'), true) $$, '42501', null, 'finance cannot archive accounts'
);
select throws_ok('update public.cash_movements set amount = 1', '42501', null, 'nobody changes a movement');
select throws_ok('delete from public.cash_movements', '42501', null, 'nobody removes a movement');

select tests.sign_in_as('pending');
select is_empty('select id from public.cash_accounts', 'someone who waits for approval sees no accounts');

select * from finish();
rollback;
