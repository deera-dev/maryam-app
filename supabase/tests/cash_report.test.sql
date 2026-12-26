begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/reports.psql
select plan(18);

insert into public.document_prefixes (brand_id, document_type, prefix) values (tests.id('brand', 'a'), 'cash_entry', 'KU');
insert into public.cash_accounts (id, brand_id, name, kind) values
  (tests.id('account', 'bank'), tests.id('brand', 'a'), 'Bank', 'bank_account'),
  (tests.id('account', 'drawer'), tests.id('brand', 'a'), 'Drawer', 'cash_drawer');
insert into public.cash_categories (id, brand_id, name, kind, is_business_expense) values
  (tests.id('category', 'rent'), tests.id('brand', 'a'), 'Rent', 'money_out', true),
  (tests.id('category', 'gift'), tests.id('brand', 'a'), 'Gift', 'money_in', false);
create function tests.record(kind text, category text, amount bigint, age integer, note text default null) returns uuid language sql
as $$
  select public.record_cash_entry(
    tests.id('brand', 'a'), kind::public.cash_category_kind, tests.id('account', 'bank'), tests.id('category', category), amount,
    tests.today() - age, note
  )
$$;
create function tests.balances() returns text[] language sql security definer
as $$
  select array_agg(accounts.name || ' ' || sums.total order by accounts.name)
  from (select cash_account_id, sum(amount) as total from public.cash_movements
    where brand_id = tests.id('brand', 'a') group by cash_account_id) as sums
  join public.cash_accounts as accounts on accounts.id = sums.cash_account_id
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('owner');
select public.record_opening_balances(tests.id('brand', 'a'), tests.today() - 9, jsonb_build_array(
  jsonb_build_object('cash_account_id', tests.id('account', 'bank'), 'amount', 100000)
));
select tests.record('money_out', 'rent', 30000, 5, 'Shop');
select tests.record('money_in', 'gift', 20000, 1);
create temporary table wrong on commit drop as select tests.record('money_out', 'rent', 7000, 1) as id;
select public.void_cash_entry((select id from wrong), 'Typed twice');
select public.record_cash_transfer(tests.id('brand', 'a'), tests.id('account', 'bank'), tests.id('account', 'drawer'), 5000, 0, tests.today());
reset role;
insert into public.cash_movements (brand_id, cash_account_id, amount, occurred_on, document_number, source_type, source_id)
values (tests.id('brand', 'a'), tests.id('account', 'bank'), -40000, tests.today() - 1, 'GJ-1', 'salary_payment', tests.id('salary', 'one'));

select tests.sign_in_as('admin_a');
select throws_ok($$ select tests.report('cash', 'day', '{net}') $$, '42501', null, 'the cash is closed to an admin');
select tests.sign_in_as('owner');
select is(
  tests.report('cash', 'category', '{money_in,money_out,net,expenses}'),
  array[
    'Gaji karyawan expense 0 40000 -40000 40000',
    'Gift 20000 0 20000 0',
    'Rent expense 0 30000 -30000 30000'
  ],
  'what came in and went out, without transfers, openings and what was voided'
);
select is(
  tests.report('cash', 'day', '{money_in,money_out,net}', sort => 'newest'),
  array[tests.today() || ' 0 -7000 7000', tests.today() - 1 || ' 20000 47000 -27000', tests.today() - 5 || ' 0 30000 -30000'],
  'or per day, where voiding counts on the day it was done'
);
select is(
  tests.report('cash', 'day', '{net}', from_day => tests.today() - 6, until_day => tests.today() - 4),
  array[tests.today() - 5 || ' -30000'], 'within the days asked for'
);
select is(
  array(select distinct tests.report_total('cash', counted, 'net') from unnest(array['category', 'day', 'month', 'document']) as counted),
  '{-50000}', 'every way of counting ends at the same amount'
);
select is(
  tests.report('cash', 'account', '{opening,money_in,money_out,closing}'),
  '{Bank 0 120000 75000 45000,Drawer 0 5000 0 5000}', 'an account counts all that moved it'
);
select is(tests.report('cash', 'account', '{closing}'), tests.balances(), 'and equals its ledger');
select is(
  tests.report('cash', 'account', '{opening,money_in,money_out,closing}', from_day => tests.today() - 1, until_day => tests.today() - 1),
  '{Bank 70000 20000 47000 43000}', 'from the balance before'
);
select is(
  array(
    select amounts ->> 'money_out'
    from public.get_report(tests.id('brand', 'a'), 'cash', 'document', of_id => tests.id('category', 'rent'), sort => 'money_out')
  ),
  array['30000', '7000', '-7000'], 'a category opens to its records'
);
select results_eq(
  $$ select detail, record_kind from public.get_report(tests.id('brand', 'a'), 'cash', 'document', 'shop') $$,
  $$ values ('Rent · Bank · Shop', 'cash_entry') $$, 'each knows where it came from'
);
select is(
  tests.report_total('cash', 'document', 'net'), -50000::numeric, 'the records add up as well'
);
select is(
  (select sum((amounts ->> 'net')::numeric) from public.get_report(tests.id('brand', 'a'), 'cash', 'document', of_id => tests.id('account', 'bank'))),
  45000::numeric, 'an account opens to all of its records'
);
select throws_ok($$ select tests.report('cash', 'place', '{net}') $$, '22023', null, 'the cash is not counted per place');
reset role;
delete from public.staff_permissions where permission = 'view_salary';

select tests.sign_in_as('finance_a_b');
select is(
  tests.report('cash', 'category', '{money_out,without_salaries}'), '{Gift 0 1,Rent expense 30000 1}',
  'salaries stay out for those who may not see them, and the report says so'
);
select is(tests.report('cash', 'document', '{net}', 'GJ-1'), '{}', 'also when looked up');
select is(
  tests.report('cash', 'document', '{net}', 'GJ-1', of_id => tests.id('account', 'bank')), '{}', 'or through the account'
);
select is(tests.report('cash', 'account', '{closing}'), tests.balances(), 'only the balance counts them');
select tests.sign_in_as('admin_b');
select throws_ok($$ select tests.report('cash', 'day', '{net}') $$, '42501', null, 'another brand reads nothing');

select * from finish();
rollback;
