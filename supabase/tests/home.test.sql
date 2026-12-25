begin;
\ir fixtures/two_brands.psql
select plan(13);

update public.brand_settings set primary_color = '#2f5d62', session_timeout_minutes = 30
where brand_id = tests.id('brand', 'a');

select tests.sign_in_as('owner');
select results_eq(
  $$ select name, subdomain, primary_color, session_timeout_minutes, is_owner, roles from public.my_brands() $$,
  $$ values
    ('Brand A', 'test-a', '#2f5d62', 30, true, '{}'::public.staff_role[]),
    ('Brand B', 'test-b', null, null, true, '{}'::public.staff_role[]) $$,
  'an owner opens every brand of the company'
);

select tests.sign_in_as('cashier_a');
select results_eq(
  $$ select id, is_owner, roles from public.my_brands() $$,
  $$ values (tests.id('brand', 'a'), false, '{cashier}'::public.staff_role[]) $$,
  'staff open only the brand they work for'
);

select tests.sign_in_as('admin_a');
select results_eq(
  $$ select id, is_owner, roles from public.my_brands() $$,
  $$ values (tests.id('brand', 'a'), false, '{admin}'::public.staff_role[]) $$,
  'an admin sees their own roles, not those of their staff'
);

select tests.sign_in_as('finance_a_b');
select is((select count(*) from public.my_brands()), 2::bigint, 'staff can work for two brands');

select tests.sign_in_as('no_role');
select is_empty('select * from public.my_brands()', 'staff without a role open no brand');
select tests.sign_in_as('pending');
select is_empty('select * from public.my_brands()', 'waiting staff open no brand');
select tests.sign_in_as('closed_a');
select is_empty('select * from public.my_brands()', 'closed accounts open no brand');
select tests.sign_in_as('owner', 'aal1');
select is_empty('select * from public.my_brands()', 'an owner without a code opens no brand');

reset role;
update public.brands set archived_at = now() where id = tests.id('brand', 'b');
select tests.sign_in_as('owner');
select results_eq(
  $$ select name from public.my_brands() $$, $$ values ('Brand A') $$, 'archived brands are left out'
);

select results_eq(
  $$ select kind, amount from public.my_waiting_work(tests.id('brand', 'a')) $$,
  $$ values ('staff_approval'::public.waiting_kind, 1) $$,
  'owners see how many people wait for approval in their own company'
);
select tests.sign_in_as('admin_a');
select results_eq(
  $$ select kind, amount from public.my_waiting_work(tests.id('brand', 'a')) $$,
  $$ values ('staff_approval'::public.waiting_kind, 1) $$, 'admins see it too'
);
select is_empty(
  $$ select * from public.my_waiting_work(tests.id('brand', 'b')) $$,
  'an admin sees nothing for a brand they do not manage'
);
select tests.sign_in_as('cashier_a');
select is_empty(
  $$ select * from public.my_waiting_work(tests.id('brand', 'a')) $$,
  'staff who cannot approve are not bothered with it'
);

select * from finish();
rollback;
