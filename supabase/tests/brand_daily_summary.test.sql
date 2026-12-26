begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
\ir fixtures/store_sales.psql
select plan(38);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sales_order', 'PS'), (tests.id('brand', 'a'), 'cash_entry', 'KU');
insert into public.workers (id, brand_id, code, name, does_sewing) values
  (tests.id('worker', 'dodi'), tests.id('brand', 'a'), 'D1', 'Dodi Contoh', true);
insert into public.cash_categories (id, brand_id, name, kind, is_business_expense) values
  (tests.id('category', 'power'), tests.id('brand', 'a'), 'Power', 'money_out', true);

create function tests.summary(day date default tests.today(), brand text default 'a') returns text[] language sql
as $$
  select array(
    select concat_ws(' ', line, quantity, amount)
    from public.get_daily_summary(tests.id('brand', brand), day)
    where quantity > 0 or amount <> 0
    order by line
  )
$$;
create function tests.told(name text) returns jsonb language sql security definer
as $$
  select summary_counts from private.notifications
  where kind = 'daily_summary' and staff_id = tests.id('staff', name) and brand_id = tests.id('brand', 'a')
$$;
create function tests.at(clock time, shift integer default 0) returns timestamptz language sql
as $$ select (tests.today() + shift + clock) at time zone 'Asia/Jakarta' $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('cashier_a');
select tests.sell('one', jsonb_build_array(tests.set_of(2)), received => 400000);
select tests.sell('wrong', jsonb_build_array(tests.set_of(1)), received => 200000);
select public.void_sale(tests.id('sale', 'wrong'), 'Salah pilih');

select tests.sign_in_as('admin_a');
select public.save_sales_order(
  sales_order_id => tests.id('order', 'one'), brand_id => tests.id('brand', 'a'), kind => 'online',
  location_id => tests.id('location', 'warehouse'), ordered_on => tests.today(),
  lines => jsonb_build_array(jsonb_build_object(
    'product_item_id', tests.item('black'), 'unit', 'single_piece', 'quantity', 3, 'price', 100000
  )),
  total_price => 300000, customer_name => 'Pembeli Contoh'
);
select tests.sign_in_as('finance_a_b');
select public.record_cash_entry(
  tests.id('brand', 'a'), 'money_out', tests.id('account', 'bank'), tests.id('category', 'power'), 75000, tests.today()
);
select public.record_pay_adjustment(
  tests.id('brand', 'a'), tests.id('worker', 'dodi'), 'addition', 50000, 'Lembur', tests.today() - 3
);
select public.record_pay_adjustment(
  tests.id('brand', 'a'), tests.id('worker', 'dodi'), 'deduction', 9000, 'Denda', tests.today()
);
select public.void_pay_adjustment((select id from public.pay_adjustments where amount = 9000), 'Tidak jadi');
select public.record_salary_adjustment(
  tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), 'addition', 20000, 'Bonus', tests.today()
);
reset role;
insert into public.sewing_cards (id, brand_id, number, product_model_id, size_id, taken_on, worker_id, wage_rate, handed_in_on, handed_in_at) values
  (tests.id('card', 'one'), tests.id('brand', 'a'), 'KJ-1', tests.id('model', 'first'), tests.id('size', 'a'), tests.today() - 2,
    tests.id('worker', 'dodi'), 2000, tests.today(), now()),
  (tests.id('card', 'out'), tests.id('brand', 'a'), 'KJ-2', tests.id('model', 'first'), tests.id('size', 'large'), tests.today() - 2,
    tests.id('worker', 'dodi'), 2000, null, null);
insert into public.sewing_card_items (brand_id, sewing_card_id, cutting_result_id, quantity)
select tests.id('brand', 'a'), tests.id('card', card.name), results.id, results.quantity
from (values ('one', 'a'), ('out', 'large')) as card (name, size)
join public.cutting_results as results
  on results.product_model_id = tests.id('model', 'first') and results.size_id = tests.id('size', card.size);
insert into public.finishing_batches (id, brand_id, location_id, document_number) values
  (tests.id('batch', 'one'), tests.id('brand', 'a'), tests.id('location', 'warehouse'), 'SF-1');
insert into public.finishing_batch_items (brand_id, finishing_batch_id, product_item_id, quantity) values
  (tests.id('brand', 'a'), tests.id('batch', 'one'), tests.item('black'), 5);

select tests.sign_in_as('owner');
select is(
  tests.summary(),
  array[
    'sales 1 400000', 'sales_orders 1 300000', 'pieces_cut 22', 'pieces_sewn 11', 'pieces_finished 5',
    'money_in 400000', 'money_out 75000', 'wage_additions 1 50000', 'wage_voids 1 9000', 'salary_additions 1 20000'
  ],
  'the owner sees the whole day, counted on the day it was written down'
);
select is(tests.summary(tests.today() - 1), '{}', 'a day without work is empty');
select is(tests.summary(tests.today(), 'b'), '{}', 'another brand has its own day');

select tests.sign_in_as('admin_a');
select is(
  tests.summary(),
  array[
    'sales 1 400000', 'sales_orders 1 300000', 'pieces_cut 22', 'pieces_sewn 11', 'pieces_finished 5',
    'wage_additions 1 50000', 'wage_voids 1 9000'
  ],
  'an admin sees no cash and no salaries'
);
select tests.sign_in_as('finance_a_b');
select is(tests.summary() @> '{money_out 75000,salary_additions 1 20000}', true, 'finance sees both with the salary permission');
select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.summary() $$, '42501', null, 'a cashier cannot open it');
select tests.sign_in_as('admin_c');
select throws_ok($$ select tests.summary() $$, '42501', null, 'nor someone of another company');
select tests.sign_in_anonymously();
select throws_ok($$ select tests.summary() $$, '42501', null, 'nor a visitor');

select tests.sign_in_as('admin_a');
select lives_ok(
  $$ select public.save_daily_summary(tests.id('brand', 'a'), '19:30', '{sales,cash}') $$, 'an admin sets the time and the content'
);
select is(tests.summary(), '{sales 1 400000}', 'only the chosen parts are shown');
select throws_ok(
  $$ select public.save_daily_summary(tests.id('brand', 'a'), '19:30', '{}') $$, '23514', null, 'a summary needs something in it'
);
select lives_ok(
  $$ select public.save_daily_summary(tests.id('brand', 'a'), null, '{sales}') $$, 'it can be turned off'
);
select throws_ok(
  $$ select public.save_daily_summary(tests.id('brand', 'b'), '19:30', '{sales}') $$, '42501', null, 'not for another brand'
);
select tests.sign_in_as('finance_a_b');
select throws_ok(
  $$ select public.save_daily_summary(tests.id('brand', 'a'), '19:30', '{sales}') $$, '42501', null, 'and not by finance'
);
select is(
  (select daily_notification_time from public.brand_settings where brand_id = tests.id('brand', 'b')), '20:00'::time,
  'a new brand sends at eight in the evening'
);

reset role;
select set_config('request.jwt.claims', '', true);
delete from private.brand_daily_summaries;
select private.tell_due_summaries(tests.at('20:00'));
select is(tests.told('owner'), null, 'nothing is sent while it is turned off');

update public.brand_settings set
  daily_notification_time = '19:30', daily_summary_parts = '{sales,orders,production,cash,adjustments}'
where brand_id = tests.id('brand', 'a');
select private.tell_due_summaries(tests.at('19:29'));
select is(tests.told('owner'), null, 'nothing is sent before its time');
select private.tell_due_summaries(tests.at('21:31'));
select is(tests.told('owner'), null, 'nor long after it');
select private.tell_due_summaries(tests.at('19:33'));
select is(
  tests.told('owner'),
  '{"sales": 1, "sales_orders": 1, "pieces_cut": 22, "pieces_sewn": 11, "pieces_finished": 5, "wage_additions": 1, "wage_voids": 1, "salary_additions": 1}',
  'the owner is told the counts of the day'
);
select is(tests.told('owner')::text ~ '400000|75000', false, 'and no money');
select is(tests.told('admin_a') ? 'salary_additions', false, 'an admin is told nothing about salaries');
select is(tests.told('finance_a_b') ? 'salary_additions', true, 'finance with the permission is');
select is(tests.told('cashier_a'), null, 'a cashier gets no summary');
select is(tests.told('closed_owner'), null, 'nor a closed account');
select is(current_setting('request.jwt.claims', true), '', 'nobody stays signed in after the round');
select is(
  (select count(*)::integer from private.notifications where brand_id = tests.id('brand', 'b')), 0, 'a quiet brand stays quiet'
);

select private.tell_due_summaries(tests.at('19:38'));
select is(
  (select count(*)::integer from private.notifications where kind = 'daily_summary' and staff_id = tests.id('staff', 'owner')), 1,
  'one summary a day'
);
select is(
  (select summary_day from private.notifications where kind = 'daily_summary' and staff_id = tests.id('staff', 'owner')),
  tests.today(), 'in the evening it is about today'
);
select is(
  (select created_by from private.notifications where kind = 'daily_summary' limit 1), null, 'and nobody wrote it'
);

delete from private.notifications where kind = 'daily_summary';
delete from private.brand_daily_summaries;
update public.brand_settings set daily_notification_time = '07:00' where brand_id = tests.id('brand', 'a');
select private.tell_due_summaries(tests.at('07:00', 1));
select is(
  (select summary_day from private.notifications where kind = 'daily_summary' and staff_id = tests.id('staff', 'owner')),
  tests.today(), 'in the morning it is about yesterday'
);

select tests.sign_in_as('owner');
select is(
  (select concat_ws(' ', kind, summary_day, summary_counts ->> 'sales') from public.list_notifications(tests.id('brand', 'a'), only_kinds => '{daily_summary}')),
  concat_ws(' ', 'daily_summary', tests.today(), '1'), 'the bell keeps the summary'
);
reset role;
insert into private.notifications (brand_id, staff_id, kind, summary_day, summary_counts) values
  (tests.id('brand', 'a'), tests.id('staff', 'cashier_a'), 'daily_summary', tests.today(), '{"sales": 1}');
select tests.sign_in_as('cashier_a');
select is(public.count_unread_notifications(tests.id('brand', 'a')), 0, 'someone who lost the role loses the summary');

reset role;
delete from private.notifications where kind = 'daily_summary';
delete from private.brand_daily_summaries;
alter table private.notifications add constraint refuse_summary check (kind <> 'daily_summary');
select lives_ok($$ select private.tell_due_summaries(tests.at('07:05', 1)) $$, 'a failing summary stops nothing else');
select is((select count(*)::integer from private.brand_daily_summaries), 0, 'and is tried again the next time');
select is(
  (select count(*)::integer from private.error_logs where screen = 'brand-daily-summary'), 1, 'and is written to the error log'
);
select ok(
  exists (select from cron.job where jobname = 'send-notifications' and schedule = '*/5 * * * *'), 'it runs every five minutes'
);
select is(
  (select count(*)::integer from public.audit_log where table_name = 'brand_settings' and after_data ? 'daily_summary_parts' and staff_id = tests.id('staff', 'admin_a')),
  2, 'changing it is in the history'
);
select throws_ok(
  $$ update public.brand_settings set daily_summary_parts = '{}' $$, '23514', null, 'an empty summary cannot be stored'
);

select * from finish();
rollback;
