begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(48);

create temporary table kept_permission as
select id from public.staff_permissions
where staff_id = tests.id('staff', 'finance_a_b') and brand_id = tests.id('brand', 'a');

create function tests.save(
  minute integer, staff text, table_name text, record text, action public.audit_action,
  before_data jsonb default null, after_data jsonb default null, reason text default null,
  parent text default null, document_number text default null, giver text default null, brand text default 'a'
) returns void language sql
as $$
  insert into public.audit_log (
    company_id, brand_id, table_name, record_id, parent_id, document_number, action, before_data, after_data,
    staff_id, occurred_at, device, reason, permission_id, permission_granted_by
  )
  select
    tests.id('company', 'main'), tests.id('brand', brand), table_name, tests.id('record', record),
    tests.id('record', parent), document_number, action, before_data, after_data, tests.id('staff', staff),
    timestamptz '2030-01-01 16:30:00+00' + minute * interval '1 minute', 'Android, Chrome', reason,
    case when giver is not null then (select id from kept_permission) end, tests.id('staff', giver)
$$;

select tests.save(1, 'cashier_a', 'cash_movements', 'cash', 'create', null, '{"amount":200000}');
select tests.save(1, 'cashier_a', 'sale_items', 'item', 'create', null,
  jsonb_build_object('product_item_id', (select id from public.product_items limit 1)), null, 'sale');
select tests.save(1, 'cashier_a', 'sales', 'sale', 'create', null,
  '{"customer_name":"Bu Ani","total":200000}', null, null, 'ST-3001-0001');
select tests.save(1, 'cashier_a', 'form_drafts', 'draft', 'delete', '{"customer_name":"Bu Ani"}', null, 'saved');
select tests.save(1, 'cashier_a', 'product_items', 'hidden', 'create', null, '{}');
select tests.save(5, 'cashier_a', 'form_drafts', 'other draft', 'create', null, '{"form_name":"sale"}');
select tests.save(10, 'finance_a_b', 'sales', 'sale', 'void', '{"voided_at":null}', '{"voided_at":"2030-01-01"}',
  'Salah input', null, 'ST-3001-0001', 'owner');
select tests.save(40, 'admin_a', 'delivery_note_items', 'sent', 'create', null, jsonb_build_object(
  'product_item_id', (select id from public.product_items limit 1), 'sent_quantity', 5), null, 'note');
select tests.save(50, 'admin_a', 'delivery_note_items', 'sent', 'update', '{"received_quantity":null}',
  '{"received_quantity":4}', null, 'note');
select tests.save(60, null, 'worker_payment_accounts', 'account', 'create', null,
  '{"account_number":"998877665544","provider":"Contoh Bank","phone":"081233344455"}');
select tests.save(70, 'admin_b', 'sales', 'far sale', 'create', null, '{}', brand => 'b');

create function tests.history(
  search text default '', staff uuid[] default '{}', actions public.audit_action[] default '{}',
  parts public.history_part[] default '{}', givers uuid[] default '{}', since date default '2030-01-01',
  until date default null, sort public.history_sort default 'oldest'
) returns text[] language sql
as $$
  select array(
    select to_char(occurred_at at time zone 'UTC', 'HH24:MI') || ' ' || (entries -> 0 ->> 'source_table')
    from public.list_history(tests.id('brand', 'a'), search, staff, actions, parts, givers, since, until, sort)
  )
$$;
create function tests.app_itself() returns uuid language sql immutable
as $$ select '00000000-0000-0000-0000-000000000000'::uuid $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('owner');
select is(
  tests.history(),
  '{"16:31 sales","16:40 sales","17:10 delivery_note_items","17:20 delivery_note_items","17:30 worker_payment_accounts"}',
  'every save is one row, drafts and other brands left out'
);
select is(
  tests.history(sort => 'newest'),
  '{"17:30 worker_payment_accounts","17:20 delivery_note_items","17:10 delivery_note_items","16:40 sales","16:31 sales"}',
  'the newest comes first when asked'
);
select results_eq(
  $$ select entry_count, array(select value ->> 'source_table' from jsonb_array_elements(entries)), staff_name, device
     from public.list_history(tests.id('brand', 'a'), 'Bu Ani') $$,
  $$ values (3, '{sales,sale_items,cash_movements}'::text[], 'cashier_a', 'Android, Chrome') $$,
  'the record itself comes first, then what is in it, then what followed'
);
select results_eq(
  $$ select reason, permission_granted_by, permission_granted_at from public.list_history(tests.id('brand', 'a'), 'Salah input') $$,
  $$ values ('Salah input', 'owner', now()) $$,
  'a save tells why, who allowed it, and since when'
);
select is(
  (select entries -> 0 -> 'first_data' ->> 'sent_quantity'
   from public.list_history(tests.id('brand', 'a'), changed_from => '2030-01-02', only_staff => array[tests.id('staff', 'admin_a')])
   where entries -> 0 ->> 'action' = 'update'),
  '5', 'a changed part of a document comes with what it was at first'
);
select ok(
  (select names ? (entries -> 0 -> 'first_data' ->> 'product_item_id')
   from public.list_history(tests.id('brand', 'a'), changed_from => '2030-01-02')
   where entries -> 0 ->> 'action' = 'update'),
  'and with its name'
);

select is(tests.history(staff => array[tests.id('staff', 'finance_a_b')]), '{"16:40 sales"}', 'by who did it');
select is(tests.history(staff => array[tests.app_itself()]), '{"17:30 worker_payment_accounts"}', 'the app itself counts as someone');
select is(
  tests.history(staff => array[tests.app_itself(), tests.id('staff', 'finance_a_b')]),
  '{"16:40 sales","17:30 worker_payment_accounts"}', 'and can be picked with others'
);
select is(tests.history(actions => '{void}'), '{"16:40 sales"}', 'by the kind of change');
select is(
  tests.history(actions => '{update}'), '{"17:20 delivery_note_items"}', 'by another kind of change'
);
select is(tests.history(parts => '{deliveries}', actions => '{create}'), '{"17:10 delivery_note_items"}', 'by the part of the app');
select is(tests.history(parts => '{money}'), '{}', 'money that only followed from a sale is not a change of the money part');
select is(
  tests.history(parts => '{drafts}'), '{"16:31 sales","16:35 form_drafts"}', 'drafts are shown when they are asked for'
);
select is(tests.history(givers => array[tests.id('staff', 'owner')]), '{"16:40 sales"}', 'by who allowed it');
select is(
  tests.history(until => '2030-01-01'), '{"16:31 sales","16:40 sales"}', 'a day ends at midnight in Jakarta'
);
select is(
  tests.history(since => '2030-01-02'),
  '{"17:10 delivery_note_items","17:20 delivery_note_items","17:30 worker_payment_accounts"}', 'and the next begins there'
);

select is(tests.history('st-3001-0001'), '{"16:31 sales","16:40 sales"}', 'found by a document number');
select is(tests.history('finance_a'), '{"16:40 sales"}', 'found by who did it');
select is(tests.history('contoh bank'), '{"17:30 worker_payment_accounts"}', 'found by a word inside');
select is(
  tests.history('W-001-WLF'), '{"16:31 sales","17:10 delivery_note_items"}', 'found by the code of what was sold or sent'
);
select is(tests.history('998877665544'), '{}', 'an account number is not searched');
select is(tests.history('081233344455'), '{}', 'nor is a phone number');
select is(tests.history('%'), '{}', 'a percent sign is just a sign');
select is(tests.history('nothing like it'), '{}', 'other words find nothing');
select is(tests.history('  '), tests.history(), 'blanks are no search');

select is(
  (select id from public.list_history(tests.id('brand', 'a'), changed_from => '2030-01-01', sort => 'oldest', page_size => 1)),
  (extract(epoch from timestamptz '2030-01-01 16:31:00+00') * 1000000)::bigint || '_' || tests.id('staff', 'cashier_a'),
  'a page holds as many saves as asked'
);
reset role;
create function tests.pages(sort public.history_sort) returns text[] language plpgsql
as $$
declare
  last_id text;
  found text[] := '{}';
begin
  loop
    select id into last_id
    from public.list_history(tests.id('brand', 'a'), changed_from => '2030-01-01', sort => sort, after_id => last_id, page_size => 1);
    exit when last_id is null;
    found := found || last_id;
  end loop;
  return found;
end
$$;
grant execute on all functions in schema tests to authenticated;
select tests.sign_in_as('owner');
select is(cardinality(tests.pages('newest')), 5, 'every page goes on where the last one stopped');
select is(cardinality(tests.pages('oldest')), 5, 'in the other order too');
select is((tests.pages('oldest'))[1], (tests.pages('newest'))[5], 'both orders hold the same saves');

select results_eq(
  $$ select array(select value ->> 'source_table' from jsonb_array_elements(entries))
     from public.list_history_entries(tests.id('brand', 'a'), (tests.pages('oldest'))[1], 1, 1) $$,
  $$ values ('{sale_items}'::text[]) $$, 'the rest of a long save is read in parts'
);
select results_eq(
  $$ select entries, names from public.list_history_entries(tests.id('brand', 'a'), (tests.pages('oldest'))[1], 9) $$,
  $$ values ('[]'::jsonb, '{}'::jsonb) $$, 'until nothing is left'
);
select results_eq(
  $$ select name, made_changes, gave_permission from public.list_history_people(tests.id('brand', 'a'))
     where name in ('cashier_a', 'cashier_b', 'owner') $$,
  $$ values ('cashier_a', true, false), ('owner', false, true) $$,
  'the people to pick from did or allowed something'
);

select throws_ok($$ select * from private.history_tables $$, '42501', null, 'the list of tables stays inside');
select throws_ok(
  $$ select * from public.list_history(tests.id('brand', 'c')) $$, '42501', null, 'not of another company'
);
select throws_ok($$ select * from public.list_history(null) $$, '42501', null, 'nor of no brand');
select is(
  (select count(*) from public.list_history(tests.id('brand', 'b'), changed_from => '2030-01-01')), 1::bigint,
  'another brand of the same owner has its own list'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select * from public.list_history(tests.id('brand', 'a')) $$, '42501', null, 'an admin does not read the whole history'
);
select throws_ok(
  $$ select * from public.list_history_entries(tests.id('brand', 'a'), '1_00000000-0000-0000-0000-000000000000') $$,
  '42501', null, 'nor one save of it'
);
select throws_ok(
  $$ select * from public.list_history_people(tests.id('brand', 'a')) $$, '42501', null, 'nor the people in it'
);
select tests.sign_in_as('finance_a_b');
select throws_ok($$ select * from public.list_history(tests.id('brand', 'a')) $$, '42501', null, 'nor finance');
select tests.sign_in_as('closed_owner');
select throws_ok($$ select * from public.list_history(tests.id('brand', 'a')) $$, '42501', null, 'nor a closed owner');
select tests.sign_in_anonymously();
select throws_ok($$ select * from public.list_history(tests.id('brand', 'a')) $$, '42501', null, 'nor a visitor');

reset role;
insert into private.secret_columns values ('companies', 'name', 'view_salary');
update public.companies set name = 'Secret name' where id = tests.id('company', 'main');
select tests.sign_in_as('owner');
select ok(
  not exists (
    select from public.list_history(tests.id('brand', 'a'), only_parts => '{settings}')
    where entries::text like '%Secret name%'
  ),
  'a value nobody may see is left out, also for a changed record without a brand'
);
select ok(
  exists (
    select from public.list_history(tests.id('brand', 'a'), only_parts => '{settings}') as save
    cross join lateral jsonb_array_elements(save.entries) as entry
    where entry -> 'hidden_columns' ? 'name'
  ),
  'and only its name is told'
);

reset role;
select is_empty(
  $$ select distinct t.relname from pg_trigger g join pg_class t on t.oid = g.tgrelid
     where g.tgfoid in ('private.write_audit_log'::regproc, 'private.write_draft_log'::regproc)
       and t.relname not in (select table_name from private.history_tables) $$,
  'every table that records its history has a place in private.history_tables'
);
select is_empty(
  $$ select table_name from private.history_tables where place in ('main', 'detail') and parts = '{}' $$,
  'and a part of the app to find it by'
);
select is(
  (select count(*) from public.audit_log where search_text like '%998877665544%'), 0::bigint,
  'no account number is kept in the words to search'
);

select * from finish();
rollback;
