begin;
\ir fixtures/two_brands.psql
select plan(21);

insert into private.secret_columns values ('sizes', 'sort_order', 'view_cost');

select tests.sign_in_as('admin_a');
update public.sizes set name = 'Large', sort_order = 9 where id = tests.id('size', 'a');
select public.set_staff_access(
  tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), '{cashier,sewing}', array[tests.id('location', 'a')]
);

select results_eq(
  $$ select action::text, before_data, after_data, hidden_columns, staff_name
     from public.list_record_history('sizes', tests.id('size', 'a')) limit 1 $$,
  $$ values ('update', '{"name":"Size a"}'::jsonb, '{"name":"Large"}'::jsonb, '{sort_order}'::text[], 'admin_a') $$,
  'secret columns are named without their values'
);
select results_eq(
  $$ select source_table, after_data ->> 'role' from public.list_record_history('staff', tests.id('staff', 'cashier_a'))
     where after_data ->> 'role' = 'sewing' $$,
  $$ values ('staff_brand_roles', 'sewing') $$,
  'the history of staff includes their roles'
);
select results_eq(
  $$ select names ->> tests.id('location', 'a')::text
     from public.list_record_history('staff', tests.id('staff', 'cashier_a')) where source_table = 'staff_locations' $$,
  $$ values ('Store a') $$,
  'linked records are named'
);
select is(
  (select min(id) from public.list_record_history('staff', tests.id('staff', 'cashier_a'), page_size => 1)) >
  (select max(id) from public.list_record_history(
    'staff', tests.id('staff', 'cashier_a'),
    (select id from public.list_record_history('staff', tests.id('staff', 'cashier_a'), page_size => 1))
  )),
  true, 'the next page holds older entries'
);
select is_empty(
  $$ select id from public.list_record_history('staff', tests.id('staff', 'finance_a_b'))
     where coalesce(after_data, before_data) ->> 'brand_id' = tests.id('brand', 'b')::text $$,
  'an admin does not see roles given in another brand'
);
select throws_ok(
  $$ select * from public.list_record_history('staff', tests.id('staff', 'cashier_b')) $$,
  '42501', null, 'the history of a record nobody may read is refused'
);
select throws_ok(
  $$ select * from public.list_record_history('sizes', tests.id('size', 'b')) $$,
  '42501', null, 'the history of another brand is refused'
);
select throws_ok(
  $$ select * from public.list_record_history('sizes; drop table public.sizes', tests.id('size', 'a')) $$,
  '42P01', null, 'a table name is never run as a command'
);
select throws_ok(
  $$ select * from private.secret_columns $$, '42501', null, 'staff cannot read the list of secret columns'
);

select tests.sign_in_as('owner');
select results_eq(
  $$ select before_data ->> 'sort_order', after_data ->> 'sort_order', hidden_columns
     from public.list_record_history('sizes', tests.id('size', 'a')) limit 1 $$,
  $$ values ('1', '9', '{}'::text[]) $$,
  'an owner sees every value'
);
insert into public.staff_permissions (company_id, staff_id, brand_id, permission) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'view_cost'),
  (tests.id('company', 'main'), tests.id('staff', 'cashier_b'), tests.id('brand', 'b'), 'view_cost');

select tests.sign_in_as('cashier_a');
select is(
  (select after_data ->> 'sort_order' from public.list_record_history('sizes', tests.id('size', 'a')) limit 1),
  '9', 'staff with the permission see the value'
);
select isnt_empty(
  $$ select id from public.list_record_history('staff', tests.id('staff', 'cashier_a')) where source_table = 'staff_permissions' $$,
  'staff see changes to their own access'
);
select throws_ok(
  $$ select * from public.list_record_history('staff', tests.id('staff', 'admin_a')) $$,
  '42501', null, 'staff cannot read the history of colleagues'
);

select tests.sign_in_as('finance_a_b');
select is(
  (select hidden_columns from public.list_record_history('sizes', tests.id('size', 'a')) limit 1),
  '{sort_order}', 'another special permission does not open a secret column'
);

select tests.sign_in_as('pending');
select throws_ok(
  $$ select * from public.list_record_history('staff', tests.id('staff', 'pending')) $$,
  '42501', null, 'staff waiting for approval read no history'
);

select tests.sign_in_anonymously();
select throws_ok(
  $$ select * from public.list_record_history('sizes', tests.id('size', 'a')) $$,
  '42501', null, 'visitors read no history'
);

reset role;
select results_eq(
  $$ select parent_id from public.audit_log where table_name = 'staff_permissions' order by id desc limit 1 $$,
  $$ values (tests.id('staff', 'cashier_b')) $$, 'an entry of a linked row points to its record'
);
select is(
  (select parent_id from public.audit_log where table_name = 'sizes' order by id desc limit 1), null,
  'an entry of a record on its own has no parent'
);
select is_empty(
  $$ select secret.table_name, secret.column_name from private.secret_columns as secret
     left join information_schema.columns as c
       on c.table_schema = 'public' and c.table_name = secret.table_name and c.column_name = secret.column_name
     where c.column_name is null $$,
  'every secret column exists'
);
select is_empty(
  $$ select c.table_name, c.column_name from information_schema.columns as c
     join information_schema.tables as t using (table_schema, table_name)
     where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
       and c.column_name ~ '(^|_)(cost|cogs|wage|salary)(_|$)'
       and not exists (
         select from private.secret_columns as secret
         where secret.table_name = c.table_name and secret.column_name = c.column_name
       ) $$,
  'every column about costs, wages or salaries is secret in the history'
);
select is_empty(
  $$ select c.table_name from information_schema.columns as c
     join information_schema.tables as t using (table_schema, table_name)
     where c.table_schema = 'public' and t.table_type = 'BASE TABLE' and c.column_name = 'name'
       and c.table_name <> 'companies'
       and not exists (
         select from information_schema.view_table_usage as used
         where used.view_schema = 'private' and used.view_name = 'record_names' and used.table_name = c.table_name
       ) $$,
  'every named record shows its name in the history'
);

select * from finish();
rollback;
