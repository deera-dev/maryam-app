begin;
\ir fixtures/two_brands.psql
select plan(14);

insert into public.workers (id, brand_id, code, name, phone)
values (tests.id('worker', 'a'), tests.id('brand', 'a'), 'J01', 'Worker A', null);
insert into public.finishing_tasks (id, brand_id, name, sort_order)
values (tests.id('task', 'a'), tests.id('brand', 'a'), 'Iron', 1);
insert into public.finishing_rates (brand_id, finishing_task_id, amount, effective_from)
values (tests.id('brand', 'a'), tests.id('task', 'a'), 700, current_date);
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'fabric_warehouse');

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
     (tests.id('company', 'main'), tests.id('staff', 'admin_a'), tests.id('brand', 'a'), 'finance') $$,
  '42501', null, 'an admin cannot give themselves another role'
);
select is_empty(
  $$ delete from public.staff_brand_roles where staff_id = tests.id('staff', 'admin_a') returning id $$,
  'an admin cannot remove their own role'
);
select isnt_empty(
  $$ select id from public.list_record_history('finishing_tasks', tests.id('task', 'a'))
     where source_table = 'finishing_rates' $$,
  'a manager sees the rates in the history of finishing work'
);

select tests.sign_in_as('cashier_a');
select isnt_empty(
  $$ select id from public.list_record_history('finishing_tasks', tests.id('task', 'a')) $$,
  'a cashier sees the history of finishing work'
);
select is_empty(
  $$ select id from public.list_record_history('finishing_tasks', tests.id('task', 'a'))
     where source_table = 'finishing_rates' $$,
  'but not the rates, which their role cannot read'
);

reset role;
insert into public.worker_payment_accounts (brand_id, worker_id, kind, provider, account_number, account_holder)
select tests.id('brand', 'a'), tests.id('worker', 'a'), enum_first(null::public.payment_account_kind), 'Bank X', '123456', 'Worker A';
select tests.sign_in_as('no_role');
insert into public.colors (id, brand_id, name) values
  (tests.id('worker', 'a'), tests.id('brand', 'a'), 'Black'),
  (tests.id('staff', 'owner'), tests.id('brand', 'a'), 'White');
select results_eq(
  $$ select distinct source_table from public.list_record_history('colors', tests.id('worker', 'a')) $$,
  $$ values ('colors') $$,
  'a record made with the id of another record does not open the history of that one'
);

select tests.sign_in_as('owner');
update public.sizes set name = 'Large' where id = tests.id('size', 'a');
select results_eq(
  $$ select staff_name from public.list_record_history('sizes', tests.id('size', 'a')) limit 1 $$,
  $$ values ('owner') $$,
  'a record made with the id of a person does not take over their name'
);
select isnt_empty(
  $$ select id from public.list_record_history('workers', tests.id('worker', 'a'))
     where source_table = 'worker_payment_accounts' $$,
  'the history of a worker still holds what belongs to them'
);

reset role;
select is_empty(
  $$ select tables.relname, split_part(convert_from(triggers.tgargs, 'UTF8'), E'\\x00', 1)
     from pg_trigger as triggers join pg_class as tables on tables.oid = triggers.tgrelid
     where triggers.tgfoid = 'private.write_audit_log'::regproc and triggers.tgnargs > 0
       and not exists (select from private.history_parents as parents where parents.child_table = tables.relname) $$,
  'every table that shows in the history of another one says which'
);

set local role service_role;
select public.begin_sign_in('person' || number, '10.5.0.1') from generate_series(1, 100) as number;
select results_eq(
  $$ select allowed from public.begin_sign_in('cashier_a', '10.5.0.1') $$, $$ values (false) $$,
  'one address cannot try one account after another'
);
select results_eq(
  $$ select allowed from public.begin_sign_in('cashier_a', '10.5.0.2') $$, $$ values (true) $$,
  'other addresses are not held back by that'
);

reset role;
select tests.sign_in_as('pending');
select isnt(public.record_error('First', '/waiting'), null, 'an account that waits for approval can report an error');
select public.record_error('Second', '/waiting');
select is(public.record_error('Third', '/waiting'), null, 'but only a few');
select tests.sign_in_as('cashier_a');
select public.record_error(message, '/sales') from unnest(array['One', 'Two']) as message;
select isnt(public.record_error('Three', '/sales'), null, 'active staff can report more');

select * from finish();
rollback;
