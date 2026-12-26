begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
select plan(69);

create function tests.price(task text, amount bigint, model text default null, wait integer default 0) returns void language sql
as $$
  select public.save_finishing_rates(
    tests.id('brand', 'a'), tests.today() + wait,
    jsonb_build_array(jsonb_build_object('finishing_task_id', tests.id('task', task), 'amount', amount)),
    tests.id('model', model)
  )
$$;
create function tests.rate_of(worker text) returns bigint language sql security definer
as $$ select rate from public.finishing_work_logs where worker_id = tests.id('worker', worker) and voided_at is null $$;
create function tests.rates() returns text[] language sql
as $$
  select array(
    select concat_ws(' ', task_name, model_code, coalesce(amount::text, 'base'), case when is_upcoming then 'later' end)
    from public.list_finishing_rates(tests.id('brand', 'a'))
  )
$$;
create function tests.stock() returns integer language sql security definer
as $$ select coalesce(sum(quantity), 0)::integer from public.stock_movements where source_type = 'production' and brand_id = tests.id('brand', 'a') $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('finisher');
select is(tests.at_finishing(), 'at_finishing 12 12 0 0 0 0', 'pieces that passed inspection are at finishing');
select throws_ok($$ select tests.work(tests.did('buttons', 'rina', 4)) $$, 'FN003', null, 'a task without a rate cannot be recorded');
select throws_ok($$ select tests.work(tests.did('ironing', 'tuti', 4)) $$, 'FN004', null, 'a sewer does no finishing');
select throws_ok($$ select tests.work(tests.did('b', 'rina', 4)) $$, 'FN004', null, 'a task of another brand is refused');
select throws_ok($$ select tests.work(tests.did('ironing', 'rina', 0)) $$, 'ST005', null, 'nothing done is no work');
select throws_ok(
  $$ select public.record_finishing_work(tests.id('model', 'one'), tests.today() + 1, jsonb_build_array(tests.did('ironing', 'rina', 1))) $$,
  'FN005', null, 'not tomorrow'
);
select throws_ok(
  $$ select tests.work(tests.did('ironing', 'rina', 8), tests.did('ironing', 'sari', 5)) $$,
  'FN001', null, 'one task never counts more pieces than arrived'
);
select tests.work(tests.did('ironing', 'rina', 8), tests.did('ironing', 'sari', 2));
select results_eq(
  $$ select worker_name, quantity, rate, amount, status::text, note from public.list_finishing_work(tests.id('brand', 'a'), sort => 'quantity') $$,
  $$ values ('Rina', 8, 500::bigint, 4000::bigint, 'unpaid', 'Two irons'), ('Sari', 2, 500, 1000, 'unpaid', 'Two irons') $$,
  'one task can be shared by two people'
);
select throws_ok($$ select tests.work(tests.did('ironing', 'rina', 3)) $$, 'FN001', null, 'earlier work counts too');
select is(
  (select tasks -> 0 ->> 'name' || ' ' || (tasks -> 0 ->> 'done') from public.list_finishing_models(tests.id('brand', 'a'))),
  'Ironing 10', 'the list tells how far each task is'
);
select results_eq(
  $$ select task ->> 'name', (task ->> 'done')::integer, (task ->> 'rate')::integer
     from public.get_finishing_model(tests.id('model', 'one')), jsonb_array_elements(tasks) as task $$,
  $$ values ('Ironing', 10, 500), ('Buttons', 0, null) $$, 'and so does the model'
);
select results_eq(
  $$ select code, unpaid_pieces, unpaid_wage from public.list_finishing_workers(tests.id('brand', 'a'), sort => 'amount') $$,
  $$ values ('30', 8, 4000::bigint), ('29', 2, 1000) $$, 'finishing sees the running wage of its workers only'
);

select throws_ok(
  $$ select public.save_finishing_rates(tests.id('brand', 'a'), tests.today(), '[]') $$, '42501', null, 'finishing sets no rates'
);
select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.save_finishing_rates(tests.id('brand', 'a'), tests.today() - 1, '[]') $$, 'WG001', null, 'rates do not change in the past'
);
select tests.price('ironing', 700, 'one');
select is(tests.rate_of('rina'), 700::bigint, 'a special rate wins and corrects work that is not paid yet');
select tests.price('ironing', 600);
select is(tests.rate_of('rina'), 700::bigint, 'also over a new base rate');
select tests.price('ironing', 600);
select is(tests.rates(), array['Ironing 600', 'Ironing W-001-WLF 700'], 'the list holds the rates in force');
select tests.price('ironing', 900, null, 3);
select is(tests.rates(), array['Ironing 600', 'Ironing 900 later', 'Ironing W-001-WLF 700'], 'and those still to come');
select lives_ok(
  $$ select public.cancel_finishing_rate(id) from public.list_finishing_rates(tests.id('brand', 'a')) where is_upcoming $$,
  'a rate to come can be cancelled'
);
select throws_ok(
  $$ select public.cancel_finishing_rate(id) from public.list_finishing_rates(tests.id('brand', 'a'), only_scopes => '{base}') $$,
  'WG002', null, 'a rate in force cannot'
);
select tests.price('ironing', null, 'one');
select is(tests.rates(), array['Ironing 600'], 'a special rate can be taken off');
select is(tests.rate_of('rina'), 600::bigint, 'and the base rate counts again');
select is(
  (select amount from public.list_finishing_tasks(tests.id('brand', 'a')) where name = 'Ironing'), 600::bigint, 'tasks show their base rate'
);
select tests.price('buttons', 300);

select public.save_finishing_task(tests.id('task', 'label'), tests.id('brand', 'a'), ' Label ');
select throws_ok(
  $$ select public.save_finishing_task(gen_random_uuid(), tests.id('brand', 'a'), 'label') $$, '23505', null, 'a task is named once'
);
select public.order_finishing_tasks(tests.id('brand', 'a'), array[tests.id('task', 'label'), tests.id('task', 'ironing'), tests.id('task', 'buttons')]);
select is(
  array(select name from public.list_finishing_tasks(tests.id('brand', 'a'))), array['Label', 'Ironing', 'Buttons'], 'tasks keep their order'
);
select public.set_finishing_task_archived(tests.id('task', 'label'), true);
select is(cardinality(array(select id from public.list_finishing_tasks(tests.id('brand', 'a')))), 2, 'an archived task is left out');
select tests.sign_in_as('finisher');
select throws_ok(
  $$ select public.set_finishing_task_archived(tests.id('task', 'label'), false) $$, '42501', null, 'only managers change tasks'
);

select throws_ok($$ select tests.found('rejected', 'black', 7) $$, 'FN002', null, 'no more rejects than pieces');
select throws_ok($$ select tests.found('repair', 'black', 1) $$, '23514', null, 'a repair needs its sewing card');
select throws_ok($$ select tests.found('repair', 'black', 1, 'crooked', 2) $$, 'FN006', null, 'that holds the pieces');
select results_eq(
  $$ select number like '%0001', maker_name, quantity from public.list_finishing_cards(tests.id('model', 'one')) $$,
  $$ values (true, 'Sari', 6), (true, 'Sari', 6) $$, 'the cards of a model can be chosen'
);
select tests.found('repair', 'black', 2, 'crooked', 1);
select is(tests.at_finishing(), 'at_finishing 12 10 2 0 0 0', 'a repair leaves finishing');
select tests.found('rejected', 'white', 1, 'crooked', 1);
select tests.found('rejected', 'white', 1, 'stain', 1);
select tests.found('rejected', 'black', 1, 'crooked');
select is(tests.at_finishing(), 'at_finishing 12 7 2 3 0 0', 'rejects are counted apart');
select throws_ok($$ select tests.hand_over('x', 4, 0) $$, 'FN002', null, 'what is away cannot be handed over');
select public.return_finishing_repair(tests.defect('repair'));
select throws_ok($$ select public.return_finishing_repair(tests.defect('repair')) $$, 'FN009', null, 'a repair comes back once');
select is(tests.at_finishing(), 'at_finishing 12 9 0 3 0 0', 'a repair comes back to finishing');
select results_eq(
  $$ select status::text, quantity, maker_name from public.list_finishing_defects(tests.id('brand', 'a'), only_statuses => '{returned}') $$,
  $$ values ('returned', 2, 'Sari') $$, 'the list remembers it'
);
select is(
  array(select color_name || ' ' || size_name from public.list_finishing_defects(tests.id('brand', 'a'), sort => 'color')),
  array['1 · Black Size a', '1 · Black Size a', '2 · White Size a', '2 · White Size a'], 'sorted by color'
);
select is(
  (select count(*)::integer from public.list_finishing_defects(tests.id('brand', 'a'), sort => 'size', only_size_ids => array[tests.id('size', 'a')])),
  4, 'found by size'
);
select is_empty(
  $$ select id from public.list_finishing_defects(tests.id('brand', 'a'), only_size_ids => array[tests.id('size', 'large')]) $$,
  'and no other size'
);
select is(
  (select count(*)::integer from public.list_finishing_defects(tests.id('brand', 'a'), 'white')), 2, 'searched by color'
);

select tests.sign_in_as('sewing');
select throws_ok(
  $$ select public.void_inspection((select id from public.inspections), 'Wrong') $$, 'IN006', null, 'an inspection stays once finishing used it'
);
select throws_ok(
  $$ select tests.hand_over('x', 1, 0) $$, '42501', null, 'the sewing table hands nothing over'
);
select tests.sign_in_as('finisher');
select throws_ok($$ select tests.hand_over('x', 1, 1, 'fabric') $$, 'ST007', null, 'finished goods do not go to the fabric room');
select tests.hand_over('first', 5, 4);
select is(tests.at_finishing(), 'on_its_way 12 0 0 3 9 0', 'handed over goods wait for the warehouse');
select throws_ok($$ select tests.receive('first', 5, 4) $$, '42501', null, 'finishing does not receive its own goods');
select is(
  (select concat_ws(' ', status, quantity, model_codes, can_receive, can_void) from public.list_finishing_batches(tests.id('brand', 'a'))
    join lateral (select can_receive, can_void from public.get_finishing_batch(id)) as opened on true),
  'sent 9 W-001-WLF f t', 'the batch can still be taken back'
);

select tests.sign_in_as('keeper');
select throws_ok(
  $$ select public.receive_finishing_batch(tests.id('batch', 'first'), '[]') $$, 'DN003', null, 'every line is counted'
);
select throws_ok($$ select tests.receive('first', 6, 4) $$, '23514', null, 'no more than was handed over');
select tests.receive('first', 5, 3);
select is(tests.at_finishing(), 'at_finishing 12 1 0 3 0 8', 'a missing piece is still at finishing');
select is(tests.stock(), 8, 'received goods are in stock');
select throws_ok($$ select tests.receive('first', 5, 3) $$, 'FN010', null, 'goods are received once');
select public.void_finishing_batch(tests.id('batch', 'first'), 'Counted wrong');
select is(tests.stock(), 0, 'a voided batch leaves the stock');
select is(tests.at_finishing(), 'at_finishing 12 9 0 3 0 0', 'and goes back to finishing');
select throws_ok(
  $$ select public.void_finishing_batch(tests.id('batch', 'first'), 'Again') $$, 'FN008', null, 'a batch is voided once'
);

select tests.sign_in_as('finisher');
select tests.hand_over('second', 5, 4);
select tests.sign_in_as('keeper');
select tests.receive('second', 5, 4);
select is(tests.at_finishing(), 'finished 12 0 0 3 0 9', 'a model without pieces left is finished');
select is_empty($$ select id from public.list_finishing_models(tests.id('brand', 'a')) $$, 'and leaves the daily list');

select tests.sign_in_as('finisher');
select lives_ok(
  $$ select public.void_finishing_work(tests.log('ironing', 'sari'), 'Wrong person') $$, 'work can be voided'
);
select results_eq(
  $$ select quantity, void_reason from public.list_finishing_work(tests.id('brand', 'a'), only_statuses => '{voided}') $$,
  $$ values (2, 'Wrong person') $$, 'with its reason'
);
reset role;
select results_eq(
  $$ select count(*)::integer, sum(amount)::integer from public.deduction_proposals where voided_at is null $$,
  $$ values (1, 2000) $$, 'only a sewing fault with a card asks for a deduction'
);
select tests.sign_in_as('finisher');
select public.void_finishing_defect(id, 'Not broken') from public.list_finishing_defects(tests.id('brand', 'a'), only_reason_ids => array[tests.id('reason', 'crooked')])
where status = 'rejected' and card_number is not null;
reset role;
select is_empty($$ select id from public.deduction_proposals where voided_at is null $$, 'voiding the reject drops the deduction');

select tests.sign_in_as('admin_b');
select throws_ok(
  $$ select * from public.list_finishing_work(tests.id('brand', 'a')) $$, '42501', null, 'another brand sees no work'
);
select is(
  (select count(*) from public.finishing_work_logs) + (select count(*) from public.finishing_defects)
    + (select count(*) from public.finishing_batches) + (select count(*) from public.finishing_batch_items)
    + (select count(*) from public.finishing_rates),
  0::bigint, 'nor its tables'
);
select is(array(select name from public.finishing_tasks), array['Ironing'], 'only its own tasks');
select tests.sign_in_as('cashier_a');
select is(
  (select count(*) from public.finishing_work_logs) + (select count(*) from public.finishing_rates), 0::bigint, 'a cashier sees no wages'
);
select throws_ok($$ select * from public.get_finishing_model(tests.id('model', 'one')) $$, '42501', null, 'and no progress');
reset role;
select throws_ok(
  $$ update public.locations set archived_at = now() where id = tests.id('location', 'warehouse') $$, 'ST006', null, 'a location with goods stays'
);
select ok(
  (select count(distinct table_name) = 6 from public.audit_log where table_name like 'finishing%'), 'every step is in the history'
);
select is(
  (select count(*)::integer from public.finishing_work_logs where note = 'Two irons'), 2, 'notes are trimmed'
);

select * from finish();
rollback;
