begin;
\ir fixtures/two_brands.psql
select plan(38);

insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'no_role'), tests.id('brand', 'a'), 'sewing'),
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'cutting');

create function tests.save(
  worker text, code text, name text, number text default null, brand text default 'a', sewing boolean default true
) returns void language sql
as $$
  select public.save_worker(
    tests.id('worker', worker), tests.id('brand', brand), code, name, null, ' ', sewing, false, false,
    'bank', ' Bank Contoh ', number, name
  )
$$;
create function tests.workers(
  search text default '', only_kinds public.work_kind[] default '{}',
  only_statuses public.master_status[] default '{}', sort public.worker_sort default 'code'
) returns text[] language sql
as $$ select array(select name from public.list_workers(tests.id('brand', 'a'), search, only_kinds, only_statuses, sort)) $$;
create function tests.similar(name text, number text default '', worker text default 'none') returns text[] language sql
as $$
  select array(
    select concat_ws(' ', worker_code, resemblance)
    from public.find_similar_workers(tests.id('brand', 'a'), tests.id('worker', worker), name, number)
  )
$$;
create function tests.save_sheet(workers jsonb) returns void language sql
as $$ select public.save_worker_sheet(tests.id('brand', 'a'), workers) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select lives_ok($$ select tests.save('dodi', ' 12a ', ' Dodi ', '1234 5678-90') $$, 'sewing staff add a worker');
select results_eq(
  $$ select code, name, note from public.workers $$, $$ values ('12A', 'Dodi', null) $$, 'code, name and note are tidied up'
);
select results_eq(
  $$ select kind::text, provider, account_number, account_holder from public.worker_payment_accounts $$,
  $$ values ('bank', 'Bank Contoh', '1234567890', 'Dodi') $$, 'and so is the account'
);
select tests.save('dodi', '12A', 'Dodi', '1234567890');
select is((select count(*) from public.worker_payment_accounts), 1::bigint, 'the same account is not written again');
select tests.save('dodi', '12A', 'Dodi', '99887766');
select results_eq(
  $$ select account_number, replaced_at is null from public.worker_payment_accounts order by replaced_at nulls last $$,
  $$ values ('1234567890', false), ('99887766', true) $$, 'a new account keeps the old one as history'
);
select throws_ok($$ select tests.save('x', '12a', 'Rudi') $$, '23505', null, 'a code is used once');
select throws_ok($$ select tests.save('x', '13', 'Rudi', '123') $$, '23514', null, 'an account number can be too short');
select throws_ok($$ select tests.save('x', '13', 'Rudi', sewing => false) $$, '23514', null, 'a worker does some work');
select throws_ok($$ select tests.save('x', '13', 'Rudi', brand => 'b') $$, '42501', null, 'another brand stays closed');

select tests.save('sari', '9', 'Sari Contoh');
select is(tests.workers(), '{Sari Contoh,Dodi}', 'short codes come first');
select is(tests.workers(sort => 'name'), '{Dodi,Sari Contoh}', 'names are sorted too');
select is(tests.workers('12'), '{Dodi}', 'a code can be searched');
select is(tests.workers(only_kinds => '{finishing}'), '{}', 'the kind of work narrows the list');
select is(tests.workers(only_kinds => '{sewing,samples}'), '{Sari Contoh,Dodi}', 'any chosen kind counts');
select results_eq(
  $$ select name from public.list_workers(tests.id('brand', 'a'), page_size => 1, after_id => tests.id('worker', 'sari')) $$,
  $$ values ('Dodi') $$, 'the next page goes on after the last row'
);

select is(tests.similar('Dodit'), '{"12A name"}', 'a name that looks alike is pointed out');
select is(tests.similar('Wulandari'), '{}', 'another name is not');
select is(tests.similar('Wulandari', '9988 7766'), '{"12A account_number"}', 'an account in use is pointed out');
select is(tests.similar('Dodi', '99887766', 'dodi'), '{}', 'but not to the worker it belongs to');

select public.set_worker_archived(tests.id('worker', 'dodi'), true);
select is(tests.workers(), '{Sari Contoh}', 'an archived worker leaves the list');
select lives_ok($$ select tests.save('rudi', '12A', 'Rudi') $$, 'and frees the code');
select throws_ok(
  $$ select public.set_worker_archived(tests.id('worker', 'dodi'), false) $$, '23505', null,
  'so the old one cannot come back with it'
);
select results_eq(
  $$ select source_table, action::text, hidden_columns from public.list_record_history('workers', tests.id('worker', 'dodi')) limit 2 $$,
  $$ values ('workers', 'archive', '{}'::text[]), ('worker_payment_accounts', 'create', '{account_number}') $$,
  'every change is part of the history, without account numbers'
);

select tests.sign_in_as('cashier_a');
select is(tests.workers(), '{}', 'cutting staff do not see the workers');
select is_empty($$ select from public.worker_payment_accounts $$, 'nor their accounts');
select throws_ok($$ select tests.save('x', '14', 'Tono') $$, '42501', null, 'and do not add any');
select throws_ok(
  $$ select public.set_worker_archived(tests.id('worker', 'sari'), true) $$, '42501', null, 'nor archive them'
);
select tests.sign_in_as('finance_a_b');
select is((select count(*) from public.worker_payment_accounts), 2::bigint, 'finance sees the accounts');
select tests.sign_in_as('cashier_b');
select is(tests.workers(), '{}', 'staff of another brand see nothing');

select tests.sign_in_as('no_role');
select lives_ok(
  $$ select tests.save_sheet(jsonb_build_array(
    jsonb_build_object('worker_id', tests.id('worker', 'mira'), 'code', ' 77b ', 'name', ' Mira ', 'work_kind', 'finishing',
      'account_kind', 'e_wallet', 'provider', 'DANA', 'account_number', '0812 0000', 'account_holder', 'Mira'),
    jsonb_build_object('worker_id', tests.id('worker', 'joko'), 'code', '78', 'name', 'Joko', 'work_kind', 'sewing')
  )) $$, 'sewing staff add many workers at once'
);
select results_eq(
  $$ select code, name, does_sewing, does_finishing from public.workers where code in ('77B', '78') order by code $$,
  $$ values ('77B', 'Mira', false, true), ('78', 'Joko', true, false) $$, 'each with the kind of work'
);
select lives_ok(
  $$ select tests.save_sheet(jsonb_build_array(jsonb_build_object(
    'worker_id', tests.id('worker', 'joko'), 'account_kind', 'bank', 'provider', 'Bank Contoh', 'account_number', '555666', 'account_holder', 'Joko'
  ))) $$, 'someone known only gets an account'
);
select results_eq(
  $$ select row ->> 'code', row ->> 'account_number', (row ->> 'has_old_advance')::boolean
     from jsonb_array_elements(public.get_worker_sheet(tests.id('brand', 'a'))) as row where row ->> 'code' in ('77B', '78') $$,
  $$ values ('77B', '08120000', false), ('78', '555666', false) $$, 'and the sheet shows it'
);
select throws_ok(
  $$ select tests.save_sheet(jsonb_build_array(jsonb_build_object('worker_id', tests.id('worker', 'joko'), 'old_advance', 50000))) $$,
  '42501', null, 'only an owner records old advances'
);
select tests.sign_in_as('owner');
select tests.save_sheet(jsonb_build_array(jsonb_build_object('worker_id', tests.id('worker', 'joko'), 'old_advance', 50000)));
select is(
  (select advance from public.list_workers(tests.id('brand', 'a')) where code = '78'), 50000::bigint, 'an old advance counts as owed'
);
select throws_ok(
  $$ select tests.save_sheet(jsonb_build_array(jsonb_build_object('worker_id', tests.id('worker', 'joko'), 'old_advance', 1000))) $$,
  'WP013', null, 'and is recorded once'
);
select throws_ok($$ select tests.save_sheet('[]') $$, '23514', null, 'an empty sheet is refused');
select tests.sign_in_as('cashier_b');
select throws_ok(
  $$ select public.get_worker_sheet(tests.id('brand', 'a')) $$, '42501', null, 'nobody of another brand opens it'
);

select * from finish();
rollback;
