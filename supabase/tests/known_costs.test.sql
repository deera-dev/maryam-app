begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
select plan(28);

create function tests.costs(model text default 'one') returns text language sql
as $$
  select concat_ws(' ', status, 'each', unit_cost, 'so far', cost_so_far, 'complete', production_cost, gaps::text)
  from public.get_product_costs(tests.id('model', model))
$$;
create function tests.sheet(costs jsonb, brand text default 'a') returns void language sql
as $$ select public.save_cost_sheet(tests.id('brand', brand), costs) $$;
create function tests.typed(model text, changes jsonb) returns jsonb language sql
as $$ select jsonb_build_object('product_model_id', tests.id('model', model)) || changes $$;
create function tests.found(model text) returns jsonb language sql
as $$
  select found.value from jsonb_array_elements(public.get_cost_sheet(tests.id('brand', 'a'))) as found
  where found.value ->> 'id' = tests.id('model', model)::text
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('owner');
select is(
  tests.costs(), 'provisional each 14000 so far 14000 complete {supply,cutting,finishing,fixed_cost}', 'parts nobody recorded are missing'
);
select lives_ok(
  $$ select public.save_product_costs(
    tests.id('model', 'one'), '[]', without_supplies => true, without_finishing => true
  ) $$, 'a model can go without supplies and finishing'
);
select is(tests.costs(), 'provisional each 14000 so far 14000 complete {cutting,fixed_cost}', 'and then nothing of those is missing');
select lives_ok(
  $$ select public.save_product_costs(tests.id('model', 'one'), '[]', known_cost => 65000) $$,
  'a cost that is known can be typed as it is'
);
select is(tests.costs(), 'final each 65000 so far 65000 complete {fixed_cost}', 'and counts while parts are missing');
select lives_ok(
  $$ select public.save_product_costs(
    tests.id('model', 'one'), '[{"part": "cutting", "unit_price": 1000}]',
    known_cost => 65000, without_supplies => true, without_finishing => true
  ) $$, 'the parts can be typed beside it'
);
select is(tests.costs(), 'provisional each 15000 so far 15000 complete {fixed_cost}', 'once every part is there, the parts count');
select is(
  (select typed ->> 'known_cost' || ' ' || (typed ->> 'counts_known') from public.get_product_costs(tests.id('model', 'one'))),
  '65000 false', 'and the known cost is kept but not used'
);
select lives_ok(
  $$ select public.save_product_costs(tests.id('model', 'one'), '[]', known_cost => 65000) $$, 'until a part is missing again'
);

select lives_ok(
  $$ select public.record_past_model(
    tests.id('model', 'old'), tests.id('brand', 'a'), tests.id('cutter', 'wawan'), 90, tests.id('fabric', 'wolfis'), tests.today() - 90
  ) $$, 'an old code has no cut'
);
select results_eq(
  $$ select code, pieces, cost_so_far from public.list_product_costs(tests.id('brand', 'a'), 'W-090') $$,
  $$ values ('W-090-WLF', 0, null::bigint) $$, 'but shows among the costs'
);
select is(tests.found('old') ->> 'is_missing', 'true', 'as one that is not complete');
select lives_ok(
  $$ select tests.sheet(jsonb_build_array(
    tests.typed('old', '{"known_cost": 50000}'), tests.typed('one', '{"typed": {"cutting": 1500}, "without_finishing": true}')
  )) $$, 'many codes are filled at once'
);
select is(tests.costs('old'), 'final each 50000 so far 50000 complete {fixed_cost}', 'the old code has a cost now');
select results_eq(
  $$ select (tests.found('one') ->> 'known_cost')::bigint, (tests.found('one') -> 'typed' ->> 'cutting')::bigint, (tests.found('one') ->> 'without_finishing')::boolean $$,
  $$ values (65000::bigint, 1500::bigint, true) $$, 'empty cells change nothing'
);
select lives_ok(
  $$ select public.save_product_costs(
    tests.id('model', 'one'), '[{"part": "cutting", "unit_price": 30000, "for_pieces": 20}]'
  ) $$, 'the form of one code can empty it again'
);
select is((tests.found('one') -> 'known_cost')::text, 'null', 'so the cost is worked out again');
select throws_ok(
  $$ select tests.sheet(jsonb_build_array(tests.typed('one', '{"typed": {"cutting": 1000}}'))) $$, 'MC001', null,
  'what was typed in detail is not replaced from the table'
);
select is(tests.found('one') -> 'detailed', '["cutting"]', 'and the table knows which part that is');
select is(tests.found('one') -> 'recorded', '["fabric", "sewing"]', 'and which parts are recorded already');
select lives_ok(
  $$ select tests.sheet(jsonb_build_array(tests.typed('old', '{"typed": {"fabric": 30000, "cutting": 4000, "sewing": 9000, "finishing": 2000}}'))) $$,
  'every part can be typed per piece'
);
select lives_ok(
  $$ select tests.sheet(jsonb_build_array(tests.typed('old', '{"typed": {"fabric": 31000, "finishing": 0}}'))) $$, 'and corrected'
);
select is(
  tests.found('old') -> 'typed', '{"fabric": 31000, "cutting": 4000, "sewing": 9000}', 'where a zero takes the amount away'
);
select throws_ok($$ select tests.sheet('[]') $$, '23514', null, 'an empty sheet saves nothing');
select throws_ok(
  $$ select tests.sheet(jsonb_build_array(tests.typed('one', '{"known_cost": 1}')), 'b') $$, '42501', null,
  'codes of another brand stay out of reach'
);
select throws_ok($$ select tests.sheet(jsonb_build_array(tests.typed('one', '{"known_cost": -1}'))) $$, '23514', null, 'a cost is never below zero');

select tests.sign_in_as('cashier_a');
select throws_ok($$ select public.get_cost_sheet(tests.id('brand', 'a')) $$, '42501', null, 'a cashier does not see costs');
select throws_ok($$ select tests.sheet(jsonb_build_array(tests.typed('one', '{"known_cost": 1}'))) $$, '42501', null, 'nor change them');

select * from finish();
rollback;
