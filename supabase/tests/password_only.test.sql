begin;
\ir fixtures/two_brands.psql
select plan(5);

select tests.sign_in_as('owner');
select isnt_empty('select id from public.brands', 'an owner gets in with a password');
select lives_ok(
  $$ insert into public.staff_permissions (company_id, staff_id, brand_id, permission) values
     (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'view_cost') $$,
  'an owner can give a permission'
);

select tests.sign_in_as('admin_a');
select isnt_empty('select id from public.brands', 'an admin gets in with a password');

select tests.sign_in_as('closed_owner');
select is_empty('select id from public.brands', 'a closed owner stays out');

select tests.sign_in_as('pending');
select is_empty('select id from public.brands', 'new staff stay out until they are approved');

select * from finish();
rollback;
