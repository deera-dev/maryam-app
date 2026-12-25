begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finished_goods.psql
select plan(22);

create function tests.opening(model text, variadic pieces jsonb[]) returns jsonb language sql
as $$ select jsonb_build_object('product_model_id', tests.id('model', model), 'pieces', to_jsonb(pieces)) $$;
create function tests.old_code(model text, number integer, fabric text default 'wolfis') returns jsonb language sql
as $$
  select jsonb_build_object(
    'id', tests.id('model', model), 'cutter_id', tests.id('cutter', 'wawan'), 'sequence_number', number,
    'main_fabric_id', tests.id('fabric', fabric), 'cut_on', '2026-01-02'
  )
$$;
create function tests.save(
  openings jsonb[], past_models jsonb default '[]', new_colors jsonb default '[]', location text default 'warehouse',
  brand text default 'a'
) returns void language sql
as $$
  select public.record_opening_stocks(
    tests.id('brand', brand), tests.id('location', location), to_jsonb(openings), past_models, new_colors, ' Shelf two '
  )
$$;
create function tests.sheet_model(code text) returns jsonb language sql
as $$
  select model from jsonb_array_elements(public.get_opening_sheet(tests.id('brand', 'a')) -> 'models') as listed (model)
  where model ->> 'code' = sheet_model.code
$$;
create function tests.openings() returns bigint language sql security definer
as $$ select count(*) from public.stock_openings $$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_b');
select throws_ok(
  $$ select public.get_opening_sheet(tests.id('brand', 'a')) $$, '42501', null, 'another brand opens no sheet'
);
select tests.sign_in_as('cashier_a');
select throws_ok($$ select public.get_opening_sheet(tests.id('brand', 'a')) $$, '42501', null, 'nor does a cashier');
select throws_ok(
  $$ select tests.save(array[tests.opening('first', tests.goods('black', 5))]) $$, '42501', null, 'who saves none either'
);

select tests.sign_in_as('sender');
select is(
  (select array_agg(concat_ws(' ', color ->> 'name', jsonb_array_length(color -> 'size_ids')) order by place)
   from jsonb_array_elements(tests.sheet_model('W-001-WLF') -> 'colorways') with ordinality as colors (color, place)),
  '{1 · Black 2,2 · White 2}', 'the sheet has the colors and sizes of a cut'
);
select is(tests.sheet_model('W-001-WLF') -> 'opened_location_ids', '[]', 'and where it was recorded before');
select lives_ok(
  $$ select tests.save(array[
    tests.opening('first', tests.goods('black', 5), tests.goods('white', 3, 'large')),
    tests.opening('second', tests.goods('white', 4))
  ]) $$, 'the warehouse records several codes at once'
);
select is(tests.on_hand('first', 'warehouse'), array[
  '1 · Black Size a 5', '1 · Black Large 0', '2 · White Size a 0', '2 · White Large 3'
], 'the first is in stock');
select is(tests.on_hand('second', 'warehouse'), '{"2 · White Size a 4"}', 'and so is the second');
select is(
  tests.sheet_model('W-001-WLF') -> 'opened_location_ids', to_jsonb(array[tests.id('location', 'warehouse')]),
  'the sheet knows it was recorded'
);
select is(
  (select array_agg(distinct note) from public.stock_openings), '{Shelf two}', 'the note goes with every code'
);
select throws_ok(
  $$ select tests.save(array[tests.opening('second', tests.goods('white', 1))]) $$, '23505', null, 'a code is recorded once per location'
);
select throws_ok(
  $$ select tests.save(array[
    tests.opening('first', tests.goods('black', 5)), tests.opening('second', tests.goods('white', 4), tests.goods('black', 1))
  ], location => 'second') $$, 'ST003', null, 'a color that was not cut is refused'
);
select throws_ok(
  $$ select tests.save(array[
    tests.opening('first', tests.goods('black', 5)),
    jsonb_build_object('product_model_id', tests.id('model', 'second'), 'pieces', '[]'::jsonb)
  ], location => 'second') $$,
  'ST005', null, 'and so is a code without pieces'
);
select throws_ok($$ select tests.save('{}') $$, 'ST005', null, 'and an empty sheet');
select is(tests.openings(), 2::bigint, 'nothing of a refused sheet is kept');
select throws_ok(
  $$ select tests.save(
    array[tests.opening('old', tests.goods('black', 2, kind => 'color'))], jsonb_build_array(tests.old_code('old', 124))
  ) $$, '42501', null, 'the warehouse adds no codes'
);
select throws_ok(
  $$ select tests.save(
    array[tests.opening('first', tests.goods('black', 2))],
    new_colors => jsonb_build_array(jsonb_build_object('id', tests.id('color', 'pink'), 'name', 'Pink')), location => 'second'
  ) $$, '42501', null, 'nor colors'
);

select tests.sign_in_as('admin_a');
select lives_ok(
  $$ select tests.save(
    array[
      tests.opening('old', tests.goods('black', 2, kind => 'color'), tests.goods('pink', 1, kind => 'color')),
      tests.opening('first', tests.goods('black', 2))
    ],
    jsonb_build_array(tests.old_code('old', 124)),
    jsonb_build_array(jsonb_build_object('id', tests.id('color', 'pink'), 'name', ' Pink ')),
    'second'
  ) $$, 'an admin adds old codes and colors on the way'
);
select is(tests.on_hand('old', 'second'), '{"Black Size a 2","Pink Size a 1"}', 'and they are in stock');
select is(tests.sheet_model('W-124-WLF') -> 'is_cut', 'false', 'an old code was not cut here');
select throws_ok(
  $$ select tests.save(
    array[tests.opening('twin', tests.goods('black', 2, kind => 'color'))], jsonb_build_array(tests.old_code('twin', 124))
  ) $$, '23505', null, 'a number is used once'
);
select throws_ok(
  $$ select tests.save(array[tests.opening('first', tests.goods('black', 2))], brand => 'b') $$, '42501', null,
  'the location has to be of the brand'
);

select * from finish();
rollback;
