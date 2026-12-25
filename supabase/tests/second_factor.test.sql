begin;
\ir fixtures/two_brands.psql
select plan(8);

select tests.sign_in_as('owner', 'aal1');
select is_empty('select id from public.brands', 'an owner without the second step sees nothing');
select results_eq(
  'select status::text, needs_second_factor from public.my_account()', $$ values ('active', true) $$,
  'an owner is told that the second step is needed'
);
select throws_ok(
  $$ insert into public.staff_permissions (company_id, staff_id, brand_id, permission) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'view_cost') $$,
  '42501', null, 'an owner without the second step cannot give a permission'
);

select tests.sign_in_as('admin_a', 'aal1');
select is_empty('select id from public.brands', 'an admin without the second step sees nothing');

select tests.sign_in_as('admin_a', 'aal2');
select isnt_empty('select id from public.brands', 'an admin with the second step gets in');
select results_eq(
  'select needs_second_factor from public.my_account()', $$ values (false) $$, 'the second step is asked once'
);

select tests.sign_in_as('cashier_a', 'aal1');
select isnt_empty('select id from public.brands', 'a cashier needs no second step');

select set_config('request.jwt.claims', json_build_object('sub', tests.id('user', 'owner'), 'role', 'authenticated')::text, true);
select is_empty('select id from public.brands', 'a session without a level counts as one step');

select * from finish();
rollback;
