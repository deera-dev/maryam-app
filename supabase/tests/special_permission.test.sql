begin;
\ir fixtures/two_brands.psql
select plan(6);
grant execute on function private.require_permission(uuid, public.staff_permission) to authenticated;

create function tests.void_reason_entry() returns public.audit_log
language sql security definer
as $$ select * from public.audit_log order by id desc limit 1 $$;
grant execute on function tests.void_reason_entry() to authenticated;

select tests.sign_in_as('cashier_a');
select throws_ok(
  $$ select private.require_permission(tests.id('brand', 'a'), 'edit_price') $$,
  '42501', null, 'staff without the permission are refused'
);

select tests.sign_in_as('cashier_b');
select throws_ok(
  $$ select private.require_permission(tests.id('brand', 'a'), 'edit_price') $$,
  '42501', null, 'a permission in one brand does not count in another'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select private.require_permission(tests.id('brand', 'a'), 'edit_price') $$,
  '42501', null, 'an admin needs the permission too'
);

select tests.sign_in_as('owner');
insert into public.staff_permissions (company_id, staff_id, brand_id, permission)
values (tests.id('company', 'main'), tests.id('staff', 'admin_a'), tests.id('brand', 'a'), 'edit_price');
select lives_ok(
  $$ select private.require_permission(tests.id('brand', 'a'), 'edit_price') $$, 'an owner needs no permission'
);

select tests.sign_in_as('admin_a');
select private.require_permission(tests.id('brand', 'a'), 'edit_price');
select set_config('app.reason', 'Price correction', true);
update public.sizes set name = 'Changed' where id = tests.id('size', 'a');
select is((tests.void_reason_entry()).permission_granted_by, tests.id('staff', 'owner'), 'an entry names who gave the permission that was used');
select is((tests.void_reason_entry()).reason, 'Price correction', 'an entry records the reason');

select * from finish();
rollback;
