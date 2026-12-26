begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
insert into public.supply_types (id, brand_id, name) values (tests.id('supply_type', 'a'), tests.id('brand', 'a'), 'Buttons');
insert into public.supplies (id, brand_id, supply_type_id, name, unit) values
  (tests.id('supply', 'button'), tests.id('brand', 'a'), tests.id('supply_type', 'a'), 'Button', 'piece');
insert into public.purchases (id, brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price, created_by)
values (
  tests.id('purchase', 'button'), tests.id('brand', 'a'), 'supply', 'button', tests.id('supplier', 'a'), tests.today() - 9,
  'credit', tests.today() + 30, 20000, tests.id('staff', 'admin_a')
);
insert into public.supply_lots (brand_id, purchase_id, supply_id, quantity, total_price)
values (tests.id('brand', 'a'), tests.id('purchase', 'button'), tests.id('supply', 'button'), 200, 20000);
select plan(47);

create function tests.costs() returns text language sql
as $$
  select concat_ws(' ', status, unit_cost, '+', fixed_cost, 'so far', cost_so_far, 'complete', production_cost, gaps)
  from public.get_product_costs(tests.id('model', 'one'))
$$;
create function tests.stores() returns text language sql
as $$
  select string_agg(concat_ws(' ', store ->> 'name', store ->> 'unit_cost'), ', ')
  from public.get_product_costs(tests.id('model', 'one')) as costs
  cross join jsonb_array_elements(costs.store_costs) as store
$$;
create function tests.each(name text, amount bigint, store text default null) returns jsonb language sql
as $$ select jsonb_build_object('name', name, 'amount', amount, 'location_id', tests.id('location', store)) $$;
create function tests.yearly(name text, total bigint, pieces integer, store text default null) returns jsonb language sql
as $$
  select jsonb_build_object(
    'name', name, 'yearly_total', total, 'yearly_pieces', pieces, 'location_id', tests.id('location', store)
  )
$$;
create function tests.save_costs(
  age integer, lines jsonb, step integer default 500, is_confirmed boolean default false, brand text default 'a'
) returns uuid language sql
as $$ select public.save_fixed_costs(tests.id('brand', brand), tests.today() - age, step, lines, is_confirmed) $$;
create function tests.sheets(statuses text default '{}', search text default '') returns text[] language sql
as $$
  select array(
    select concat_ws(' ', tests.today() - starts_on, status, production_total, store_total, names)
    from public.list_fixed_cost_sheets(tests.id('brand', 'a'), search, statuses::public.fixed_cost_sheet_status[])
  )
$$;
create function tests.finish_everything() returns void language plpgsql
as $$
begin
  perform tests.sign_in_as('sewing');
  perform tests.inspect(2, 4, 4, 0);
  perform tests.sign_in_as('finisher');
  perform tests.work(tests.did('ironing', 'rina', 20));
  perform tests.hand_over('one', 10, 10);
  perform tests.sign_in_as('keeper');
  perform tests.receive('one', 10, 10);
end
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('owner');
select is(
  tests.costs(), 'provisional 14000 + so far 14000 complete {supply,cutting,finishing,fixed_cost}',
  'without costs per piece the cost of production stays open'
);
select is_empty($$ select id from public.get_fixed_costs(tests.id('brand', 'a')) $$, 'nothing is in use yet');
select results_eq(
  $$ select amounts, production_total, stores -> 0 ->> 'added', model_count, changed_final_count
     from public.preview_fixed_costs(tests.id('brand', 'a'), tests.today(), 500, jsonb_build_array(
       tests.each('Power', 1200), tests.yearly('Salaries', 1000000, 300), tests.yearly('Rent', 600000, 300, 'a')
     )) $$,
  $$ values ('[1200, 3500, 2000]'::jsonb, 4700::bigint, '2000', 1, 0) $$,
  'the preview rounds a year up and counts the models it reaches'
);
select results_eq(
  $$ select step, preview.production_total from unnest(array[1, 100, 500, 1000]) as step
     cross join lateral public.preview_fixed_costs(
       tests.id('brand', 'a'), tests.today(), step, jsonb_build_array(tests.yearly('Salaries', 1000000, 300))
     ) as preview order by step $$,
  $$ values (1, 3334::bigint), (100, 3400), (500, 3500), (1000, 4000) $$, 'to the step that was chosen'
);
select is_empty($$ select id from public.fixed_cost_sheets $$, 'a preview keeps nothing');

select lives_ok($$ select tests.save_costs(10, jsonb_build_array(
  tests.each(' Power ', 1200), tests.yearly('Salaries', 1000000, 300), tests.yearly('Rent', 600000, 300, 'a'),
  tests.each('Porter', 300, 'a')
)) $$, 'an owner saves them');
select is(
  tests.costs(), 'provisional 14000 + 4700 so far 18700 complete {supply,cutting,finishing}',
  'what is known so far is what was recorded plus the fixed costs'
);
select is(tests.stores(), 'Store a', 'a store gives no cost while something is missing');
select results_eq(
  $$ select piece ->> 'name', (piece ->> 'amount')::integer from public.get_product_costs(tests.id('model', 'one')) as costs
     cross join jsonb_array_elements(costs.fixed_costs) as piece $$,
  $$ values ('Power', 1200), ('Salaries', 3500) $$, 'every cost is named, in the order typed'
);
select results_eq(
  $$ select unit_cost, fixed_cost, cost_so_far, production_cost, gaps::text, store_costs -> 0 ->> 'unit_cost'
     from public.list_product_costs(tests.id('brand', 'a')) $$,
  $$ values (14000::bigint, 4700::bigint, 18700::bigint, null::bigint, '{supply,cutting,finishing}', null) $$, 'the list says the same'
);
select is_empty(
  $$ select id from public.list_product_costs(tests.id('brand', 'a'), only_complete => true) $$, 'and finds what is incomplete'
);
select isnt_empty(
  $$ select id from public.list_product_costs(tests.id('brand', 'a'), only_complete => false) $$, 'on its own'
);

select lives_ok(
  $$ select tests.save_costs(-1, jsonb_build_array(tests.each('Power', 9000))) $$, 'a change may start tomorrow'
);
select is(
  tests.costs(), 'provisional 14000 + 4700 so far 18700 complete {supply,cutting,finishing}',
  'and leaves what was cut before as it was'
);
select is(
  tests.sheets(), array['-1 upcoming 9000 0 Power', '10 current 4700 2300 Power, Salaries, Rent, Porter'],
  'both are listed, the newest first'
);
select results_eq(
  $$ select ends_on - tests.today(), production_total, jsonb_array_length(lines), lines -> 2 ->> 'location_name', model_count
     from public.get_fixed_costs(tests.id('brand', 'a')) $$,
  $$ values (0, 4700::bigint, 4, 'Store a', 1) $$, 'the ones in use today open by themselves'
);
select is(tests.sheets(search => 'porter'), array['10 current 4700 2300 Power, Salaries, Rent, Porter'], 'a name finds them');

select lives_ok($$ select tests.save_costs(10, jsonb_build_array(tests.each('Power', 2000))) $$, 'the same day again');
select is(
  tests.costs(), 'provisional 14000 + 2000 so far 16000 complete {supply,cutting,finishing}', 'replaces what was there'
);
select is(
  tests.sheets('{replaced}'), array['10 replaced 4700 2300 Power, Salaries, Rent, Porter'], 'and keeps it to look back at'
);

select tests.finish_everything();
select tests.sign_in_as('owner');
select is(
  tests.costs(), 'final 14500 + 2000 so far 16500 complete {supply,cutting}', 'a finished model keeps the amounts of its cutting day'
);
select throws_ok(
  $$ select tests.save_costs(0, jsonb_build_array(tests.each('Power', 5000))) $$, 'PS003', null,
  'a finished model never changes without a word'
);
select is(
  tests.costs(), 'final 14500 + 2000 so far 16500 complete {supply,cutting}', 'so nothing changed'
);
select lives_ok(
  $$ select tests.save_costs(-1, jsonb_build_array(tests.each('Power', 5000))) $$, 'what is cut later needs no such word'
);
select lives_ok(
  $$ select tests.save_costs(0, jsonb_build_array(tests.each('Power', 5000)), is_confirmed => true) $$, 'the owner may say so'
);
select is(tests.costs(), 'final 14500 + 5000 so far 19500 complete {supply,cutting}', 'then it is counted again');
select throws_ok(
  $$ select public.void_fixed_cost_sheet((select id from public.get_fixed_costs(tests.id('brand', 'a'))), ' ') $$,
  'PC003', null, 'taking costs back needs a reason'
);
select lives_ok(
  $$ select public.void_fixed_cost_sheet((select id from public.get_fixed_costs(tests.id('brand', 'a'))), 'Typed wrong') $$,
  'with one it works'
);
select is(tests.costs(), 'final 14500 + 2000 so far 16500 complete {supply,cutting}', 'and the earlier costs count again');
select lives_ok(
  $$ select public.record_supply_usages(tests.id('brand', 'a'), tests.id('model', 'one'), tests.today(), jsonb_build_array(
    jsonb_build_object('id', tests.id('usage', 'button'), 'supply_id', tests.id('supply', 'button'), 'quantity', 100)
  )) $$, 'the buttons of the model are recorded last'
);
select is(tests.costs(), 'final 15000 + 2000 so far 17000 complete {cutting}', 'the cutting is still missing');
select public.save_cutting_rates(tests.id('brand', 'a'), tests.today(), '[{"spreads": 2, "amount": 400}]');
select public.set_cutting_spreads(tests.id('brand', 'a'), jsonb_build_array(
  jsonb_build_object('product_model_id', tests.id('model', 'one'), 'spreads', 2)
));
select is(tests.costs(), 'final 15400 + 2000 so far 17400 complete 17400 {}', 'only then the cost of production is complete');
select isnt_empty(
  $$ select id from public.list_product_costs(tests.id('brand', 'a'), only_complete => true) $$, 'and the list finds it'
);
select throws_ok(
  $$ select public.void_fixed_cost_sheet((select id from public.fixed_cost_sheets where void_reason is not null), 'Again') $$,
  'PS004', null, 'once'
);

select throws_ok($$ select tests.save_costs(4000, jsonb_build_array(tests.each('Power', 1))) $$, 'PS001', null, 'not years ago');
select throws_ok($$ select tests.save_costs(-1, '[]') $$, 'PS002', null, 'not empty');
select throws_ok(
  $$ select tests.save_costs(-1, jsonb_build_array(tests.each('Rent', 1, 'b'))) $$, 'PS005', null, 'not for another brand''s store'
);
select throws_ok(
  $$ select tests.save_costs(-1, jsonb_build_array(tests.each('Rent', 1, 'warehouse'))) $$, 'PS005', null, 'nor for a warehouse'
);
select throws_ok(
  $$ select tests.save_costs(-1, jsonb_build_array(tests.each('Rent', 1), tests.each('RENT', 2))) $$, '23505', null, 'no name twice'
);
select throws_ok($$ select tests.save_costs(-1, jsonb_build_array(tests.each('Rent', -5))) $$, '23514', null, 'nothing below zero');

select tests.sign_in_as('admin_a');
select throws_ok($$ select * from public.get_fixed_costs(tests.id('brand', 'a')) $$, '42501', null, 'an admin does not open them');
select throws_ok($$ select tests.save_costs(-1, jsonb_build_array(tests.each('Rent', 1))) $$, '42501', null, 'nor save them');
select is_empty(
  $$ select id::text from public.fixed_costs union all select id::text from public.fixed_cost_sheets $$, 'nor read the tables'
);
select tests.sign_in_as('admin_c');
select throws_ok($$ select tests.sheets() $$, '42501', null, 'neither does another company');

reset role;
select ok(
  exists (
    select from public.audit_log as entry
    join public.fixed_cost_sheets as sheets on sheets.id = entry.parent_id
    where entry.table_name = 'fixed_costs' and entry.action = 'create'
  ) and exists (
    select from public.audit_log where table_name = 'fixed_cost_sheets' and action = 'void' and reason = 'Typed wrong'
  ),
  'every change is kept in the history'
);
select ok(
  not private.can_open_draft(tests.id('brand', 'a'), 'fixed_costs', null), 'nobody signed in opens no draft'
);
update public.locations set archived_at = now() where id = tests.id('location', 'a');
select tests.sign_in_as('owner');
select is(tests.stores(), null, 'a store that is gone adds nothing');

select * from finish();
rollback;
