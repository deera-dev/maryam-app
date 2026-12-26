begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
\ir fixtures/reports.psql
select plan(40);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'delivery_note', 'SJ');
insert into public.product_prices (brand_id, product_model_id, size_id, price) values
  (tests.id('brand', 'a'), tests.id('model', 'one'), tests.id('size', 'a'), 250000);
create function tests.stages(wanted text default null) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', stage, pieces, models) from public.count_production_stages(tests.id('brand', 'a'))
    where pieces > 0 and (wanted is null or stage::text = wanted)
  )
$$;
create function tests.placed(
  search text default '', stages public.production_stage[] default '{}', sort public.quantity_sort default 'code',
  after_id uuid default null, page_size integer default 30
) returns text[] language sql
as $$
  select array(
    select concat_ws(
      ' ', listed.code, uncarded, at_sewer, to_inspect, in_repair, at_finishing, on_its_way, in_warehouse, in_transit, in_store
    )
    from public.list_production_models(tests.id('brand', 'a'), search, stages, sort, after_id, page_size)
      with ordinality as listed (
        id, code, period_label, main_fabric_name, cut_on, uncarded, at_sewer, to_inspect, in_repair, at_finishing,
        on_its_way, in_warehouse, in_transit, in_store, place
      )
    order by listed.place
  )
$$;
create function tests.reached(model text) returns text[] language sql
as $$
  select array(
    select concat_ws(' ', stage, pieces, moved_by) from public.get_production_journey(tests.id('model', model))
    where moved_at is not null
  )
$$;
create function tests.reported() returns text[] language sql
as $$
  select array(
    select concat_ws(' ', id, amounts ->> 'pieces', amounts ->> 'models')
    from public.get_report(tests.id('brand', 'a'), 'production', 'stage', sort => 'step')
  )
$$;
create function tests.mark_paid(model text) returns void language sql security definer
as $$ update public.sewing_cards set is_past = true where product_model_id = tests.id('model', model) $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut(
  'two', jsonb_build_array(tests.uses('black', 4)), jsonb_build_array(tests.pieces('black', 5)), cut_on => tests.today() - 40
);
select is(
  tests.placed(), '{"W-001-WLF 0 0 8 0 12 0 0 0 0","W-002-WLF 5 0 0 0 0 0 0 0 0"}', 'the cutter sees where every code is'
);
select is(tests.reached('two'), '{"uncarded 5 no_role"}', 'and who cut it');
select tests.sign_in_as('sewing');
select public.issue_sewing_cards(tests.id('model', 'two'), tests.today(), 'medium', jsonb_build_array(
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 3, 'worker_id', tests.id('worker', 'sari'))
));
select is(tests.reached('two'), '{"uncarded 2 no_role","at_sewer 3 sewing"}', 'cards bring pieces to a sewer');
select tests.sign_in_as('finisher');
select tests.found('rejected', 'white', 1, 'crooked', 1);
select tests.found('repair', 'white', 1, 'crooked', 1);
select tests.hand_over('one', 3, 2);
select tests.hand_over('two', 1, 0);
select tests.sign_in_as('keeper');
select tests.receive('one', 3, 2);
select public.send_goods(
  tests.id('delivery', 'one'), tests.id('brand', 'a'), tests.id('location', 'warehouse'), tests.id('location', 'a'),
  jsonb_build_array(jsonb_build_object('product_item_id', tests.item('black'), 'quantity', 2))
);
select is(
  tests.stages(),
  '{"uncarded 2 1","at_sewer 3 1","to_inspect 8 1","in_repair 1 1","at_finishing 4 1","on_its_way 1 1","in_warehouse 3 1","in_transit 2 1"}',
  'the warehouse sees every stage'
);
select tests.sign_in_as('admin_a');
select public.receive_goods(
  tests.id('delivery', 'one'),
  jsonb_build_array(jsonb_build_object('product_item_id', tests.item('black'), 'quantity', 2))
);
select tests.sign_in_as('keeper');
select is(tests.stages('in_store'), '{"in_store 2 1"}', 'and what a store received');
select is(tests.stages('in_transit'), '{}', 'which is no longer on the road');
select is(
  tests.reached('one'),
  '{"uncarded 0 no_role","at_sewer 0 sewing","to_inspect 8 sewing","in_repair 1 finisher","at_finishing 4 sewing","on_its_way 1 finisher","in_warehouse 3 keeper","in_transit 0 keeper","in_store 2 admin_a"}',
  'the journey of one code, with who moved it last'
);
select is(
  (select count(*) from public.get_production_journey(tests.id('model', 'two'))), 9::bigint, 'a stage without pieces is there too'
);

select tests.sign_in_as('finance_a_b');
select is(tests.reported(), (tests.stages())[1:6], 'the production report counts the same pieces and codes');
select is(
  tests.report('production', 'position', '{uncarded,at_sewer,to_inspect,in_repair,at_finishing,on_its_way}', sort => 'name'),
  array(select array_to_string((string_to_array(line, ' '))[1:7], ' ') from unnest(tests.placed()) as line),
  'also per code'
);
select is(
  tests.placed(stages => '{at_sewer}'), '{"W-002-WLF 2 3 0 0 0 0 0 0 0"}', 'the codes of one stage'
);
select is(cardinality(tests.placed(stages => '{at_sewer,in_store}')), 2, 'or of several');
select is(tests.placed(stages => '{in_transit}'), '{}', 'a stage can be empty');
select is(tests.placed('002'), '{"W-002-WLF 2 3 0 0 0 0 0 0 0"}', 'a code can be searched');
select is(cardinality(tests.placed('whi')), 1, 'and a color');
select is(tests.placed('100%'), '{}', 'signs mean nothing special');
select is((tests.placed(sort => 'newest'))[1], (tests.placed('001'))[1], 'the newest cut first');
select is((tests.placed(sort => 'oldest'))[1], (tests.placed('002'))[1], 'or the oldest');
select is((tests.placed(sort => 'quantity'))[1], (tests.placed('001'))[1], 'or the most pieces');
select is(
  (tests.placed(stages => '{uncarded,at_sewer}', sort => 'quantity'))[1], (tests.placed('002'))[1],
  'counted in the chosen stages'
);
select is(
  tests.placed(page_size => 1, after_id => tests.id('model', 'one')), tests.placed('002'), 'page by page'
);

select tests.mark_paid('two');
select is(tests.stages('uncarded'), '{}', 'what is left of a code that was paid in the old app waits for nothing');
select is(tests.reported(), (tests.stages())[1:4], 'in the report either');
select is(cardinality(tests.placed()), 1, 'such a code is finished');
select is(tests.placed('002'), '{"W-002-WLF 0 0 0 0 0 0 0 0 0"}', 'and still found by its code');
select tests.sign_in_as('sewing');
select public.issue_sewing_cards(tests.id('model', 'two'), tests.today(), 'medium', jsonb_build_array(
  jsonb_build_object('size_id', tests.id('size', 'a'), 'quantity', 1, 'worker_id', tests.id('worker', 'sari'))
));
select is(tests.placed('002'), '{"W-002-WLF 1 1 0 0 0 0 0 0 0"}', 'a new card opens it again');
select tests.sign_in_as('admin_a');
select public.set_product_model_archived(tests.id('model', 'two'), true);
select is(tests.placed('002'), '{"W-002-WLF 0 1 0 0 0 0 0 0 0"}', 'an archived code keeps only what someone still has');

select tests.sign_in_as('sewing');
select results_eq(
  $$ select code, prices -> 0 ->> 'name', prices -> 0 ->> 'price', can_edit_photo, can_edit_prices
     from public.get_product(tests.id('model', 'one')) $$,
  $$ values ('W-001-WLF', 'Size a', null::text, false, false) $$, 'sewing opens the page of a code without its prices'
);
select is_empty($$ select from public.product_prices $$, 'which it cannot read elsewhere');
select is_empty(
  $$ select from public.list_record_history('product_models', tests.id('model', 'one')) where source_table = 'product_prices' $$,
  'nor in the history'
);
select is_empty($$ select from public.get_product_costs(tests.id('model', 'one')) $$, 'and no costs');
select throws_ok($$ select from public.get_product_stock(tests.id('model', 'one')) $$, '42501', null, 'or stock');
select tests.sign_in_as('finisher');
select results_eq(
  $$ select product.prices -> 0 ->> 'price', listed.sizes -> 0 ->> 'name', listed.sizes -> 0 ->> 'price'
     from public.get_product(tests.id('model', 'one')) as product
     cross join public.list_products(tests.id('brand', 'a'), '001') as listed $$,
  $$ values (null::text, 'Size a', null::text) $$, 'finishing sees no price on the page or in the list'
);
select is_empty($$ select from public.product_prices $$, 'and reads none');
select tests.sign_in_as('keeper');
select is(
  (select prices -> 0 ->> 'price' from public.get_product(tests.id('model', 'one'))), '250000', 'the warehouse still does'
);

select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.stages() $$, '42501', null, 'the cashier has its own pages');
select throws_ok($$ select tests.placed() $$, '42501', null, 'without this list');
select tests.sign_in_as('admin_b');
select throws_ok($$ select tests.stages() $$, '42501', null, 'another brand counts nothing');
select throws_ok($$ select tests.placed() $$, '42501', null, 'lists nothing');
select throws_ok($$ select tests.reached('one') $$, '42501', null, 'and opens nothing');

select * from finish();
rollback;
