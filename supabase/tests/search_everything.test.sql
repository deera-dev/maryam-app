begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(39);

update public.staff set full_name = 'Rina Contoh' where id = tests.id('staff', 'cashier_a');
insert into public.staff (id, company_id, username, status)
select tests.id('staff', role), tests.id('company', 'main'), 'only_' || role, 'active'
from unnest(array['sewing', 'finishing', 'fabric_warehouse']) as role;
insert into auth.users (id, email)
select tests.id('user', role), role || '@example.test' from unnest(array['sewing', 'finishing', 'fabric_warehouse']) as role;
update public.staff set user_id = tests.id('user', replace(username, 'only_', '')) where username like 'only\_%';
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
select tests.id('company', 'main'), tests.id('staff', role), tests.id('brand', 'a'), role::public.staff_role
from unnest(array['sewing', 'finishing', 'fabric_warehouse']) as role;

insert into public.workers (id, brand_id, code, name) values
  (tests.id('worker', 'dodi'), tests.id('brand', 'a'), '12', 'Dodi Sample'),
  (tests.id('worker', 'wulan'), tests.id('brand', 'a'), '7', 'Wulandari Sample'),
  (tests.id('worker', 'b'), tests.id('brand', 'b'), '12', 'Dodi Sample');
insert into public.cash_advance_movements (brand_id, worker_id, kind, amount, occurred_on)
select tests.id('brand', 'a'), tests.id('worker', 'dodi'), enum_first(null::public.cash_advance_kind), 1000, tests.today();
insert into public.wage_payments (
  id, brand_id, worker_id, pays_on, document_number, sewing_wage, additions, deductions, repayment, new_advances, balance_after
) values (
  tests.id('slip', 'dodi'), tests.id('brand', 'a'), tests.id('worker', 'dodi'), '2026-12-26', 'NT-0001', 1000, 0, 0, 0, 0, 0
);
insert into public.sewing_cards (id, brand_id, number, product_model_id, size_id, taken_on, worker_id, wage_rate, voided_at, void_reason) values
  (tests.id('card', 'one'), tests.id('brand', 'a'), 'KJ-0001', tests.id('model', 'first'), tests.id('size', 'a'), tests.today(), tests.id('worker', 'dodi'), 1000, null, null),
  (tests.id('card', 'two'), tests.id('brand', 'a'), 'KJ-0002', tests.id('model', 'first'), tests.id('size', 'a'), tests.today() - 1, tests.id('worker', 'dodi'), 1000, null, null),
  (tests.id('card', 'gone'), tests.id('brand', 'a'), 'KJ-0003', tests.id('model', 'first'), tests.id('size', 'a'), tests.today(), tests.id('worker', 'dodi'), 1000, now(), 'Wrong');
insert into public.sewing_workshops (id, brand_id, code, name) values
  (tests.id('workshop', 'sample'), tests.id('brand', 'a'), 'CMT1', 'Sample workshop');
insert into public.supply_types (id, brand_id, name) values (tests.id('supply_type', 'a'), tests.id('brand', 'a'), 'Sample thread');
insert into public.supplies (id, brand_id, supply_type_id, code, name, unit) values
  (tests.id('supply', 'a'), tests.id('brand', 'a'), tests.id('supply_type', 'a'), 'BNG', 'Sample spool', enum_first(null::public.supply_unit));
insert into public.purchases (id, brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price) values
  (tests.id('purchase', 'spool'), tests.id('brand', 'a'), 'supply', 'BL-SAMPLE', tests.id('supplier', 'a'), tests.today(), 'credit', tests.today(), 1);
insert into public.cash_accounts (id, brand_id, name, kind) values (tests.id('cash', 'a'), tests.id('brand', 'a'), 'Sample drawer', 'cash_drawer');
insert into public.reject_reasons (id, brand_id, name, is_sewing_fault) values (tests.id('reason', 'a'), tests.id('brand', 'a'), 'Sample stain', false);
insert into public.delivery_notes (id, brand_id, from_location_id, to_location_id, document_number) values
  (tests.id('delivery', 'a'), tests.id('brand', 'a'), tests.id('location', 'warehouse'), tests.id('location', 'second'), 'SJ-SAMPLE');
insert into public.finishing_batches (id, brand_id, location_id, document_number) values
  (tests.id('batch', 'a'), tests.id('brand', 'a'), tests.id('location', 'warehouse'), 'SF-SAMPLE');
insert into public.finishing_tasks (id, brand_id, name, sort_order) values (tests.id('task', 'a'), tests.id('brand', 'a'), 'Sample ironing', 1);
insert into public.stock_counts (id, brand_id, location_id, document_number) values
  (tests.id('count', 'a'), tests.id('brand', 'a'), tests.id('location', 'warehouse'), 'SO-SAMPLE');
insert into public.stock_openings (id, brand_id, location_id, product_model_id) values
  (tests.id('opening', 'a'), tests.id('brand', 'a'), tests.id('location', 'warehouse'), tests.id('model', 'first'));
insert into public.colors (id, brand_id, name) values (tests.id('color', 'sample'), tests.id('brand', 'a'), 'Sample color');
insert into public.fabric_types (id, brand_id, name) values (tests.id('type', 'sample'), tests.id('brand', 'a'), 'Sample type');
insert into public.suppliers (id, brand_id, name) values (tests.id('supplier', 'sample'), tests.id('brand', 'a'), 'Sample house');
insert into public.fabrics (id, brand_id, supplier_id, fabric_type_id, name, short_code, unit) values
  (tests.id('fabric', 'sample'), tests.id('brand', 'a'), tests.id('supplier', 'sample'), tests.id('type', 'sample'), 'Sample cloth', 'SMP', 'yard');
insert into public.work_orders (id, brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, ordered_on)
select
  tests.id('order', 'a'), models.brand_id, models.fiscal_period_id, models.cutter_id, 90, tests.id('fabric', 'sample'), 'SMP', 'W-090-SMP', tests.today()
from public.product_models as models where models.id = tests.id('model', 'first');
insert into public.resellers (id, brand_id, name, region) values
  (tests.id('reseller', 'a'), tests.id('brand', 'a'), 'Sample reseller', 'Sample region');
insert into public.customers (id, brand_id, name) values
  (tests.id('customer', 'a'), tests.id('brand', 'a'), 'Sample customer');
insert into public.sales_orders (id, brand_id, kind, document_number, reseller_id, customer_name, location_id, ordered_on) values
  (tests.id('sales_order', 'a'), tests.id('brand', 'a'), 'regional', 'PS-SAMPLE', tests.id('reseller', 'a'), 'Sample reseller', tests.id('location', 'warehouse'), tests.today());
insert into public.sales (id, brand_id, location_id, document_number, payment_method, cash_account_id, subtotal) values
  (tests.id('sale', 'a'), tests.id('brand', 'a'), tests.id('location', 'a'), 'ST-SAMPLE', 'cash', tests.id('cash', 'a'), 1000);
insert into public.order_returns (id, brand_id, sales_order_id, location_id, document_number, total, reason) values
  (tests.id('order_return', 'a'), tests.id('brand', 'a'), tests.id('sales_order', 'a'), tests.id('location', 'warehouse'), 'RP-SAMPLE', 1, 'Sample');
insert into public.sales_returns (id, brand_id, sale_id, location_id, document_number, refund_method, cash_account_id, total) values
  (tests.id('return', 'a'), tests.id('brand', 'a'), tests.id('sale', 'a'), tests.id('location', 'a'), 'RT-SAMPLE', 'cash', tests.id('cash', 'a'), 1000);
insert into public.cash_closings (id, brand_id, location_id, cash_account_id, document_number, recorded_amount, counted_amount) values
  (tests.id('closing', 'a'), tests.id('brand', 'a'), tests.id('location', 'a'), tests.id('cash', 'a'), 'TK-SAMPLE', 1000, 1000);
insert into public.staff_salaries (id, brand_id, staff_id) values (tests.id('salary', 'a'), tests.id('brand', 'a'), tests.id('staff', 'admin_a'));
insert into public.salary_payments (
  brand_id, staff_salary_id, month, document_number, base, allowances, fixed_deductions, additions, deductions, repayment, balance_after, paid_on
) values (tests.id('brand', 'a'), tests.id('salary', 'a'), '2026-12-01', 'NT-0002', 1000, 0, 0, 0, 0, 0, 0, tests.today());
insert into public.cash_categories (id, brand_id, name, kind) values
  (tests.id('category', 'a'), tests.id('brand', 'a'), 'Sample expense', 'money_out');
insert into public.problem_reports (brand_id, description, created_by) values
  (tests.id('brand', 'a'), 'Sample problem', tests.id('staff', 'owner'));
insert into public.cash_entries (brand_id, kind, document_number, cash_account_id, cash_category_id, amount, occurred_on) values
  (tests.id('brand', 'a'), 'money_out', 'KU-SAMPLE', tests.id('cash', 'a'), tests.id('category', 'a'), 1, tests.today());
insert into public.payable_payments (brand_id, supplier_id, cash_account_id, document_number, amount, paid_on) values
  (tests.id('brand', 'a'), tests.id('supplier', 'sample'), tests.id('cash', 'a'), 'BT-SAMPLE', 1, tests.today());
insert into public.purchases (id, brand_id, kind, document_number, purchased_on, payment) values
  (tests.id('opening', 'fabric'), tests.id('brand', 'a'), 'fabric', 'SA-SAMPLE', tests.today(), 'opening'),
  (tests.id('opening', 'supply'), tests.id('brand', 'a'), 'supply', 'SA-SAMPLE-2', tests.today(), 'opening');
insert into public.payables (brand_id, supplier_id, amount, incurred_on, due_date, document_number) values
  (tests.id('brand', 'a'), tests.id('supplier', 'sample'), 1, tests.today(), tests.today(), 'UL-SAMPLE');

create function tests.search(
  search text, words jsonb default '{}', kind public.search_kind default null, page_size integer default 5, brand text default 'a'
) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', found.kind, found.title)
    from public.search_everything(tests.id('brand', brand), search.search, words, search.kind, search.page_size) as found
  )
$$;
create function tests.kinds() returns text[] language sql
as $$
  select array(
    select distinct found.kind
    from unnest(array['sample', 'w-001', 'house', 'black', 'store', 'size', 'wawan', 'plain', 'warehouse', 'admin']) as typed (word)
    cross join public.search_everything(tests.id('brand', 'a'), typed.word) as found
    order by found.kind
  )::text[]
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('sewing');
select is(tests.kinds(), '{work_order,model_to_sew,sewing_card,worker,cash_advance,wage_payment}', 'sewing staff find sewing and wages');
select tests.sign_in_as('no_role');
select is(tests.kinds(), '{product,work_order,fabric,fabric_purchase,fabric_opening}', 'cutting staff find products and fabric');
select tests.sign_in_as('fabric_warehouse');
select is(tests.kinds(), '{product,work_order,fabric,fabric_purchase,supplier,color,fabric_opening}', 'the fabric warehouse also finds suppliers and colors');
select tests.sign_in_as('cashier_a');
select is(tests.kinds(), '{product,delivery_note,finishing_batch,stock_count,stock_opening}', 'a cashier finds products and stock papers');
select tests.sign_in_as('sender');
select is(
  tests.kinds(), '{product,sales_order,reseller,delivery_note,finishing_batch,stock_count,stock_opening,order_return,customer}', 'distribution also finds orders and resellers'
);
select tests.sign_in_as('finishing');
select is(tests.kinds(), '{product,delivery_note,finishing_batch,stock_count,stock_opening}', 'and finishing');
select tests.sign_in_as('finance_a_b');
select is(
  tests.kinds(),
  '{product,model_to_sew,sewing_card,worker,cash_advance,wage_payment,fabric,fabric_purchase,supply,supply_purchase,supplier,sales_order,reseller,delivery_note,finishing_batch,stock_count,stock_opening,staff_salary,salary_payment,sale,sales_return,cash_closing,cash_entry,payable_payment,cash_category,order_return,customer,fabric_opening,supply_opening,opening_payable}',
  'finance allowed to see salaries finds everything but the settings and the staff'
);
select tests.sign_in_as('admin_a');
select is(
  tests.kinds(),
  array(select kind::text from unnest(enum_range(null::public.search_kind)) as kind where kind not in (
    'staff_salary', 'salary_payment', 'cash_entry', 'payable_payment', 'cash_category', 'opening_payable'
  )),
  'an admin finds every kind but the salaries and the money'
);
select tests.sign_in_as('owner');
select is(tests.kinds(), enum_range(null::public.search_kind)::text[], 'an owner finds every kind');
select is(tests.search('dodi', brand => 'b'), '{"worker Dodi Sample"}', 'each brand is searched by itself');

select tests.sign_in_as('admin_b');
select is(tests.kinds(), '{}', 'an admin of another brand finds nothing');
select tests.sign_in_as('admin_c');
select is(tests.search('dodi'), '{}', 'nor does another company');
select tests.sign_in_as('pending');
select is(tests.search('w-001'), '{}', 'nor someone who is not approved');
select tests.sign_in_anonymously();
select throws_ok($$ select tests.search('dodi') $$, '42501', null, 'visitors cannot search');

select tests.sign_in_as('admin_a');
select is(tests.search('CASHIER_A'), '{"staff Rina Contoh"}', 'staff are found by username');
select ok(not 'staff admin_b' = any (tests.search('admin_b')), 'staff of another brand are not');

select is(tests.search('w-001', kind => 'product'), '{"product W-001-WLF"}', 'a code is found by its start');
select is(tests.search('W001', kind => 'product'), '{"product W-001-WLF"}', 'without the dashes');
select is(tests.search('w 001 wlf', kind => 'product'), '{"product W-001-WLF"}', 'and with spaces instead');
select is(
  tests.search('BLACK', kind => 'product'), '{"product W-001-WLF"}', 'products are found by color'
);
select is(tests.search('wolfis', kind => 'product'), '{"product W-001-WLF","product W-002-WLF"}', 'and by fabric');
select is(tests.search('mjf 256 / 2', kind => 'fabric'), '{"fabric MJF 256 Wolfis"}', 'fabric is found by the code of a color');
select is(tests.search('white', kind => 'fabric_purchase'), '{"fabric_purchase House a"}', 'a purchase is found by its lot');
select is(tests.search('sj-sample'), '{"delivery_note Store second"}', 'a paper is found by its number');

select is(tests.search('kj-0001'), '{"sewing_card W-001-WLF · Size a"}', 'a card is found by its number');
select is(
  array(select code from public.search_everything(tests.id('brand', 'a'), 'w-001', only_kind => 'sewing_card')),
  '{KJ-0001,KJ-0002,KJ-0003}', 'newer cards come first and voided ones last'
);
select results_eq(
  $$ select code, detail, state::text, total from public.search_everything(tests.id('brand', 'a'), 'w-001 dodi', page_size => 1) $$,
  $$ values ('KJ-0001', 'Dodi Sample', 'in_use', 3) $$, 'all words must fit, and the rest is counted'
);
select is(
  (select state::text from public.search_everything(tests.id('brand', 'a'), 'kj-0003')), 'voided', 'a voided card says so'
);

select is(
  tests.search('7')::text[] @> '{"worker Wulandari Sample"}', true, 'a worker is found by a code of one digit'
);
select is(
  tests.search('loan dodi', '{"cash_advance": "loan debt"}'), '{"cash_advance Dodi Sample"}', 'the name of a kind narrows the search'
);
select is(tests.search('loan', '{"cash_advance": "loan debt"}'), '{}', 'but is not a result by itself');
select is(
  tests.search('dodi', kind => 'worker'), '{"worker Dodi Sample"}', 'one kind can be searched alone'
);

select is(tests.search('wulndari'), '{"worker Wulandari Sample"}', 'a typing mistake still finds the name');
select is(
  array(select distinct is_guess from public.search_everything(tests.id('brand', 'a'), 'wulndari')), '{true}', 'and is marked as a guess'
);
select is(
  array(select distinct is_guess from public.search_everything(tests.id('brand', 'a'), 'wulandari')), '{false}', 'an exact word is not'
);
select is(tests.search('w-009'), '{}', 'a code that does not exist is not guessed');
select is(tests.search('100%'), '{}', 'signs have no special meaning');
select is(tests.search('  - '), '{}', 'signs alone find nothing');
select is(tests.search('sample', page_size => 1000, kind => 'worker'), '{"worker Dodi Sample","worker Wulandari Sample"}', 'names are in order');

select * from finish();
rollback;
