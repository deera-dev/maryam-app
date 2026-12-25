begin;
\ir fixtures/two_brands.psql
select plan(22);

insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
values (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'fabric_warehouse');

insert into public.suppliers (id, brand_id, name, phone, archived_at) values
  (tests.id('supplier', 'cotton'), tests.id('brand', 'a'), 'Cotton house', '0812 000 111', null),
  (tests.id('supplier', 'lace'), tests.id('brand', 'a'), 'Lace house', null, null),
  (tests.id('supplier', 'gone'), tests.id('brand', 'a'), 'Gone house', null, now()),
  (tests.id('supplier', 'b'), tests.id('brand', 'b'), 'House b', null, null);
insert into public.payables (brand_id, supplier_id, amount, incurred_on, due_date, document_number, source_type, source_id, voided_at, void_reason) values
  (tests.id('brand', 'a'), tests.id('supplier', 'lace'), 700, '2026-12-01', '2026-12-31', 'BL-1', 'purchase', gen_random_uuid(), null, null),
  (tests.id('brand', 'a'), tests.id('supplier', 'lace'), 50, '2026-12-01', '2026-12-31', 'BL-2', 'purchase', gen_random_uuid(), null, null),
  (tests.id('brand', 'a'), tests.id('supplier', 'cotton'), 900, '2026-12-01', '2026-12-31', 'BL-3', 'purchase', gen_random_uuid(), now(), 'Typo');

create function tests.supplier_names(search text default '', only_statuses public.master_status[] default '{}', only_with_debt boolean default false, sort public.supplier_sort default 'name')
returns text[] language sql
as $$ select array(select name from public.list_suppliers(tests.id('brand', 'a'), search, only_statuses, only_with_debt, sort)) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('finance_a_b');
select is(tests.supplier_names(), '{Cotton house,Lace house}', 'archived suppliers stay out unless asked for');
select is(tests.supplier_names(only_statuses => '{archived}'), '{Gone house}', 'archived suppliers can be asked for');
select is(tests.supplier_names(search => '000 1'), '{Cotton house}', 'searching also looks at the phone number');
select is(tests.supplier_names(only_with_debt => true), '{Lace house}', 'a voided debt is no debt');
select is(tests.supplier_names(sort => 'debt'), '{Lace house,Cotton house}', 'the largest debt can come first');
select results_eq(
  $$ select name from public.list_suppliers(tests.id('brand', 'a'), sort => 'debt', after_id => tests.id('supplier', 'lace')) $$,
  $$ values ('Cotton house') $$, 'the next page goes on after the last row'
);
select is((select debt from public.list_suppliers(tests.id('brand', 'a'), 'lace')), 750::bigint, 'finance sees what is owed');

select tests.sign_in_as('admin_a');
select is((select debt from public.list_suppliers(tests.id('brand', 'a'), 'lace')), null, 'an admin does not see what is owed');
select is(tests.supplier_names(only_with_debt => true), '{}', 'and cannot find it out with a filter');
select is_empty('select * from public.payables', 'nor read the debts themselves');
select is_empty($$ select * from public.list_suppliers(tests.id('brand', 'b')) $$, 'suppliers of another brand stay hidden');

select tests.sign_in_as('no_role');
select lives_ok(
  $$ select public.save_supplier(tests.id('supplier', 'new'), tests.id('brand', 'a'), ' New house ', ' ', 'Blok A') $$,
  'the fabric warehouse adds a supplier'
);
select results_eq(
  $$ select name, phone, address from public.suppliers where id = tests.id('supplier', 'new') $$,
  $$ values ('New house', null::text, 'Blok A') $$, 'and it is tidied up first'
);
select lives_ok($$ select public.set_supplier_archived(tests.id('supplier', 'new'), true) $$, 'the warehouse archives a supplier');
select throws_ok(
  $$ select public.save_supplier(gen_random_uuid(), tests.id('brand', 'a'), 'LACE HOUSE', null, null) $$,
  '23505', null, 'two suppliers in use cannot share a name'
);
select throws_ok(
  $$ select public.save_supplier(gen_random_uuid(), tests.id('brand', 'b'), 'Mine', null, null) $$,
  '42501', null, 'nobody adds suppliers to another brand'
);
select throws_ok(
  $$ select public.save_supplier(tests.id('supplier', 'b'), tests.id('brand', 'a'), 'Mine', null, null) $$,
  '42501', null, 'or changes one by naming their own brand'
);
select results_eq(
  $$ select action::text from public.list_record_history('suppliers', tests.id('supplier', 'new')) $$,
  $$ values ('archive'), ('create') $$, 'the history of a supplier is kept'
);
select throws_ok(
  $$ update public.suppliers set brand_id = tests.id('brand', 'a') $$, '42501', null, 'a supplier never moves to another brand'
);

select tests.sign_in_as('cashier_a');
select throws_ok(
  $$ select public.save_supplier(gen_random_uuid(), tests.id('brand', 'a'), 'New', null, null) $$,
  '42501', null, 'a cashier cannot add a supplier'
);
select throws_ok(
  $$ select public.set_supplier_archived(tests.id('supplier', 'lace'), true) $$, '42501', null, 'a cashier cannot archive a supplier'
);

select tests.sign_in_as('pending');
select is_empty('select id from public.suppliers', 'someone who waits for approval sees no suppliers');

select * from finish();
rollback;
