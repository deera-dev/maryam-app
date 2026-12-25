begin;
\ir fixtures/two_brands.psql
select plan(24);

update public.staff set full_name = 'Budi 100%' where id = tests.id('staff', 'cashier_a');
update public.staff set full_name = 'Zahra' where id = tests.id('staff', 'admin_a');
update public.staff set created_at = '2026-01-01' where id = tests.id('staff', 'finance_a_b');
update public.staff set created_at = '2026-02-01' where id = tests.id('staff', 'cashier_a');
insert into public.staff_locations (company_id, staff_id, brand_id, location_id)
values (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), tests.id('location', 'a'));

select tests.sign_in_as('cashier_a');
select throws_ok($$ select * from public.list_staff(tests.id('brand', 'a')) $$, '42501', null, 'a cashier cannot open the staff list');
select throws_ok(
  $$ select * from public.get_staff(tests.id('brand', 'a'), tests.id('staff', 'cashier_a')) $$, '42501', null, 'a cashier cannot open staff details'
);

select tests.sign_in_as('admin_a');
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a')) $$,
  $$ values ('pending'), ('cashier_a'), ('finance_a_b'), ('admin_a') $$,
  'staff waiting for approval come first, then names, without closed accounts'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), search => 'BUDI') $$, $$ values ('cashier_a') $$,
  'search matches part of a name in any case'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), search => ' nce_ ') $$, $$ values ('finance_a_b') $$,
  'search matches part of a username'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), search => '%') $$, $$ values ('cashier_a') $$,
  'a percent sign is searched as it is typed'
);
select is_empty($$ select username from public.list_staff(tests.id('brand', 'a'), search => 'cashier_b') $$, 'search does not reach another brand');
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), only_roles => '{cashier,admin}') $$,
  $$ values ('pending'), ('cashier_a'), ('admin_a') $$,
  'staff are filtered by role'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), only_statuses => '{closed}') $$, $$ values ('closed_a') $$,
  'closed accounts appear when asked for'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), only_location_ids => array[tests.id('location', 'a')]) $$,
  $$ values ('cashier_a') $$,
  'staff are filtered by store'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), sort => 'oldest', page_size => 2) $$,
  $$ values ('pending'), ('finance_a_b') $$,
  'staff are sorted by sign-up date'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), sort => 'newest') offset 2 $$,
  $$ values ('cashier_a'), ('finance_a_b') $$,
  'the newest sort ends with the first sign-up'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), after_id => tests.id('staff', 'finance_a_b'), page_size => 1) $$,
  $$ values ('admin_a') $$,
  'the next page starts after the last row'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), sort => 'oldest', after_id => tests.id('staff', 'finance_a_b'), page_size => 1) $$,
  $$ values ('cashier_a') $$,
  'the next page follows the chosen sort'
);
select results_eq(
  $$ select roles::text from public.list_staff(tests.id('brand', 'a'), search => 'finance') $$, $$ values ('{finance}') $$,
  'a row lists the roles'
);

select results_eq(
  $$ select username, can_change_status from public.get_staff(tests.id('brand', 'a'), tests.id('staff', 'finance_a_b')) $$,
  $$ values ('finance_a_b', false) $$,
  'details tell whether the account may be closed'
);
select is_empty(
  $$ select id from public.get_staff(tests.id('brand', 'a'), tests.id('staff', 'cashier_b')) $$, 'an admin cannot open staff of another brand'
);
select results_eq(
  $$ select roles::text, permissions::text, can_change_access, can_give_permissions
     from public.get_staff(tests.id('brand', 'a'), tests.id('staff', 'finance_a_b')) $$,
  $$ values ('{finance}', '{view_salary}', true, false) $$,
  'an admin sees access in their brand and cannot give permissions'
);
select results_eq(
  $$ select can_change_access, can_change_status
     from public.get_staff(tests.id('brand', 'a'), tests.id('staff', 'admin_a')) $$,
  $$ values (false, false) $$,
  'an admin cannot change their own access'
);
select throws_ok(
  $$ select * from public.list_staff(tests.id('brand', 'b')) $$, '42501', null, 'an admin cannot open the list of another brand'
);
select throws_ok(
  $$ select * from public.list_staff(null) $$, '42501', null, 'the list needs a brand'
);

select tests.sign_in_as('owner');
select results_eq(
  $$ select roles::text, can_give_permissions from public.get_staff(tests.id('brand', 'b'), tests.id('staff', 'cashier_a')) $$,
  $$ values ('{}', true) $$,
  'an owner sees that staff have no role in a brand yet'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'b'), only_roles => '{cashier}') $$,
  $$ values ('cashier_b') $$,
  'the role filter looks at the open brand'
);
select results_eq(
  $$ select username from public.list_staff(tests.id('brand', 'a'), search => 'owner', only_statuses => '{active,closed}') where is_owner order by username $$,
  $$ values ('closed_owner'), ('owner') $$,
  'owners are marked for owners'
);

select * from finish();
rollback;
