begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(35);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
insert into public.wage_rates (brand_id, level, amount, effective_from) values
  (tests.id('brand', 'a'), 'easy', 1000, tests.today() - 1), (tests.id('brand', 'a'), 'medium', 2000, tests.today() - 1);
insert into public.workers (id, brand_id, code, name, does_sewing, does_finishing) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari', true, false);

create function tests.bundles(size text, variadic quantities integer[]) returns jsonb language sql
as $$
  select jsonb_agg(jsonb_build_object('size_id', tests.id('size', size), 'fabric_colorway_id', null, 'quantity', quantity) order by place)
  from unnest(quantities) with ordinality as bundle (quantity, place)
$$;
create function tests.of_model(model text, level public.wage_level, cards jsonb) returns jsonb language sql
as $$ select jsonb_build_object('product_model_id', tests.id('model', model), 'wage_level', level, 'cards', cards) $$;
create function tests.issue_all(variadic models jsonb[]) returns uuid language sql
as $$ select public.issue_cards_for_models(tests.id('brand', 'a'), tests.today(), to_jsonb(models)) $$;
create function tests.made_for(model text) returns text[] language sql security definer
as $$
  select array_agg(concat_ws(' ', sizes.name, cards.taken_on, cards.wage_rate, parts.colors) order by cards.number)
  from public.sewing_cards as cards
  join public.sizes on sizes.id = cards.size_id
  cross join lateral (
    select string_agg(colorways.code || ':' || items.quantity, ' ' order by colorways.code) as colors
    from public.sewing_card_items as items
    join public.cutting_results as results on results.id = items.cutting_result_id
    join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
    where items.sewing_card_id = cards.id
  ) as parts
  where cards.product_model_id = tests.id('model', made_for.model)
$$;
create function tests.count_cards() returns integer language sql security definer
as $$ select count(*)::integer from public.sewing_cards where brand_id = tests.id('brand', 'a') $$;
create function tests.refusal(statement text) returns text language plpgsql
as $$
declare
  about text;
begin
  execute statement;
  return 'accepted';
exception when others then
  get stacked diagnostics about = pg_exception_detail;
  return concat_ws(' ', sqlstate, about);
end
$$;
create function tests.codes_to_card(only_waiting boolean default false) returns text[] language sql
as $$
  select array_agg(models.code order by models.code) from public.list_models_to_card(tests.id('brand', 'a')) as models
  where models.is_waiting or not only_waiting
$$;
create function tests.waiting(brand text default 'a') returns integer language sql
as $$
  select waiting.amount from public.my_waiting_work(tests.id('brand', brand)) as waiting where waiting.kind = 'uncarded_cut'
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut(
  model, jsonb_build_array(tests.uses('black', 1), tests.uses('white', 1)),
  jsonb_build_array(tests.pieces('black', 20), tests.pieces('white', 10), tests.pieces('black', 9, 'large'))
) from unnest(array['one', 'two', 'three', 'four', 'five']) as model;
select is(tests.waiting(), null, 'the cutting table is not told about cards to make');
select throws_ok($$ select * from public.list_models_to_card(tests.id('brand', 'a')) $$, '42501', null, 'nor shown what to card');
select throws_ok(
  $$ select tests.issue_all(tests.of_model('one', 'medium', tests.bundles('a', 5))) $$, '42501', null, 'and makes none'
);

select tests.sign_in_as('admin_a');
select is(tests.waiting(), 5, 'an admin sees how many codes wait for cards');
select tests.sign_in_as('owner');
select is(tests.waiting(), 5, 'so does the owner');
select tests.sign_in_as('finance_a_b');
select is(tests.waiting(), null, 'finance makes no cards and is not asked to');

select tests.sign_in_as('cashier_a');
select is(tests.waiting(), 5, 'the sewing table sees them too');
select results_eq(
  $$ select code, wage_level, is_waiting, sizes from public.list_models_to_card(tests.id('brand', 'a')) where code = 'W-001-WLF' $$,
  $$ values ('W-001-WLF', null::public.wage_level, true, jsonb_build_array(
    jsonb_build_object('id', tests.id('size', 'a'), 'name', 'Size a', 'remaining', 30),
    jsonb_build_object('id', tests.id('size', 'large'), 'name', 'Large', 'remaining', 9)
  )) $$, 'each code tells what is left per size'
);

select public.issue_sewing_cards(tests.id('model', 'one'), tests.today(), 'medium', tests.bundles('a', 12, 12, 6) || tests.bundles('large', 9));
select public.issue_sewing_cards(tests.id('model', 'two'), tests.today(), 'easy', tests.bundles('a', 7, 7));
create temporary table saved as
select tests.issue_all(
  tests.of_model('three', 'medium', tests.bundles('a', 12, 12, 6) || tests.bundles('large', 9)),
  tests.of_model('four', 'easy', tests.bundles('a', 7, 7))
) as batch_id;
select is(tests.made_for('three'), tests.made_for('one'), 'one save makes the same cards as one code by itself');
select is(tests.made_for('four'), tests.made_for('two'), 'also for the next code');
select is(cardinality(tests.made_for('three')), 4, 'one card per bundle');
select results_eq(
  $$ select wages.level::text from public.product_model_wages as wages
     where wages.product_model_id in (tests.id('model', 'three'), tests.id('model', 'four')) order by 1 $$,
  $$ values ('easy'), ('medium') $$, 'every code keeps its own level'
);
select is(tests.codes_to_card(), '{W-002-WLF,W-004-WLF,W-005-WLF}', 'codes that are all on cards leave the list');
select results_eq(
  $$ select model_code, quantity, print_count from public.list_sewing_cards_to_print(only_card_batch_id => (select batch_id from saved)) $$,
  $$ values ('W-003-WLF', 12, 0), ('W-003-WLF', 12, 0), ('W-003-WLF', 6, 0), ('W-003-WLF', 9, 0), ('W-004-WLF', 7, 0), ('W-004-WLF', 7, 0) $$,
  'the cards of one save are printed together, code by code'
);
select is_empty(
  $$ select * from public.list_sewing_cards_to_print(only_card_batch_id => gen_random_uuid()) $$, 'an unknown save prints nothing'
);
select public.record_sewing_card_prints(
  array(select id from public.list_sewing_cards_to_print(only_card_batch_id => (select batch_id from saved)))
);
select is(
  (select sum(print_count) from public.list_sewing_cards_to_print(only_card_batch_id => (select batch_id from saved))), 6::bigint,
  'and can be printed again'
);

select is(
  tests.refusal($$ select tests.issue_all(
    tests.of_model('five', 'medium', tests.bundles('a', 12)), tests.of_model('two', null, tests.bundles('a', 12, 5))
  ) $$),
  'KJ006 W-002-WLF', 'pieces that were taken meanwhile are refused with the code'
);
select is(tests.made_for('five'), null, 'and then no code gets cards');
select is(
  (select count(*) from public.product_model_wages where product_model_id = tests.id('model', 'five')), 0::bigint, 'or a level'
);
select is(
  tests.refusal($$ select tests.issue_all(tests.of_model('five', 'hard', tests.bundles('a', 12))) $$),
  'KJ002 W-005-WLF', 'a level without a wage names the code'
);
select is(
  tests.refusal($$ select tests.issue_all(tests.of_model('five', null, tests.bundles('a', 12))) $$),
  'KJ002 W-005-WLF', 'and so does a first card without a level'
);
select is(
  tests.refusal($$ select public.issue_cards_for_models(
    tests.id('brand', 'a'), tests.today() - 1, jsonb_build_array(tests.of_model('five', 'easy', tests.bundles('a', 12)))
  ) $$),
  'KJ004 W-005-WLF', 'nobody sews before the cut'
);
select is(
  tests.refusal($$ select tests.issue_all(tests.of_model('five', 'easy', '[]')) $$), 'KJ005 W-005-WLF', 'a code without cards is refused'
);
select throws_ok(
  $$ select public.issue_cards_for_models(tests.id('brand', 'a'), tests.today(), '[]') $$, 'KJ016', null, 'nothing to save is an error'
);
select throws_ok(
  $$ select tests.issue_all(variadic array(select tests.of_model('five', 'easy', tests.bundles('a', 1)) from generate_series(1, 51))) $$,
  'KJ016', null, 'there is a limit on codes'
);
select throws_ok(
  $$ select tests.issue_all(variadic array(
    select tests.of_model('five', 'easy', (select jsonb_agg('{}'::jsonb) from generate_series(1, 167))) from generate_series(1, 3)
  )) $$,
  'KJ016', null, 'and on cards'
);
select is(tests.count_cards(), 12, 'nothing refused left a card behind');

select tests.sign_in_as('admin_b');
select throws_ok($$ select * from public.list_models_to_card(tests.id('brand', 'a')) $$, '42501', null, 'another brand sees nothing');
select throws_ok(
  $$ select public.issue_cards_for_models(
    tests.id('brand', 'b'), tests.today(), jsonb_build_array(tests.of_model('five', 'easy', tests.bundles('a', 5)))
  ) $$, '42501', null, 'and makes no cards for a code of this one'
);
select is_empty(
  $$ select * from public.list_sewing_cards_to_print(only_card_batch_id => (select batch_id from saved)) $$, 'nor prints any'
);

reset role;
create function tests.pay_before_the_move(model text, amount integer) returns void language sql
as $$
  update public.sewing_cards set
    is_past = true, handed_in_on = taken_on, handed_in_at = now(), worker_id = tests.id('worker', 'sari')
  where id in (
    select id from public.sewing_cards where product_model_id = tests.id('model', model) order by number limit amount
  )
$$;
select tests.pay_before_the_move('two', 2), tests.pay_before_the_move('four', 1);
select tests.sign_in_as('cashier_a');
select is(
  tests.codes_to_card(only_waiting => true), '{W-004-WLF,W-005-WLF}',
  'an old code that was paid before the move and has nothing out is finished'
);
select is(tests.waiting(), 2, 'so it is not counted');
select is(tests.codes_to_card(), '{W-002-WLF,W-004-WLF,W-005-WLF}', 'but its pieces can still get cards');

select is(
  public.start_draft(
    tests.id('draft', 'cards'), tests.id('brand', 'a'), 'many_sewing_cards', tests.id('key', 'mine'), '{"rows": "typed"}',
    original => '{"rows": ""}'
  )::text, 'saved', 'the sewing table keeps a draft'
);
select public.issue_cards_for_models(
  tests.id('brand', 'a'), tests.today(), jsonb_build_array(tests.of_model('five', 'easy', tests.bundles('a', 30))),
  tests.id('draft', 'cards'), tests.id('key', 'mine')
);
select is_empty($$ select * from public.list_drafts(tests.id('brand', 'a')) $$, 'the draft ends with the save');

select * from finish();
rollback;
