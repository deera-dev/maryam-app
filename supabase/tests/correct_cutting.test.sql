begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(47);

insert into public.document_prefixes (brand_id, document_type, prefix) values
  (tests.id('brand', 'a'), 'sewing_card', 'KJ');
insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'cashier_a'), tests.id('brand', 'a'), 'sewing');
insert into public.workers (id, brand_id, code, name, does_sewing) values
  (tests.id('worker', 'sari'), tests.id('brand', 'a'), '29', 'Sari', true);
insert into public.locations (id, brand_id, kind, name) values
  (tests.id('location', 'goods'), tests.id('brand', 'a'), 'finished_goods_warehouse', 'Goods');
insert into public.wage_rates (brand_id, level, amount, effective_from) values
  (tests.id('brand', 'a'), 'medium', 5000, tests.today() - 30);

insert into public.staff_permissions (company_id, staff_id, brand_id, permission) values
  (tests.id('company', 'main'), tests.id('staff', 'admin_a'), tests.id('brand', 'a'), 'void_transaction');

create function tests.correct(
  model text, usages jsonb, results jsonb, reason text default 'Miscounted', cut_on date default tests.today(),
  note text default 'First note'
) returns void language sql
as $$ select public.correct_cutting(tests.id('model', model), cut_on, usages, results, reason, note) $$;
create function tests.usages(model text) returns text language sql security definer
as $$
  select string_agg(lots.code || ':' || trim_scale(used.quantity), ' ' order by lots.code)
  from public.fabric_usages as used join public.fabric_lots as lots on lots.id = used.fabric_lot_id
  where used.product_model_id = tests.id('model', model)
$$;
create function tests.results(model text) returns text language sql security definer
as $$
  select string_agg(coalesce(colorways.code, '-') || ':' || sizes.name || ':' || results.quantity, ' ' order by colorways.code, sizes.name)
  from public.cutting_results as results
  join public.sizes on sizes.id = results.size_id
  join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
  where results.product_model_id = tests.id('model', model)
$$;
create function tests.items(model text) returns integer language sql security definer
as $$ select count(*)::integer from public.product_items where product_model_id = tests.id('model', model) $$;
create function tests.cost(model text) returns numeric language sql security definer
as $$ select fabric_cost from private.product_model_costs where product_model_id = tests.id('model', model) $$;
create function tests.age(model text) returns void language sql security definer
as $$ update public.product_models set created_at = created_at - interval '1 hour' where id = tests.id('model', model) $$;
create function tests.changes(model text) returns text[] language sql security definer
as $$
  select array_agg(changes.table_name || ' ' || changes.action::text || ' ' || coalesce(changes.reason, '-') order by changes.table_name, changes.action::text, changes.reason)
  from public.audit_log as changes
  where changes.reason = 'Only the lining' and tests.id('model', model) is not null
$$;
create function tests.bundle(quantity integer, colorway text default null, size text default 'a') returns jsonb language sql
as $$
  select jsonb_build_object(
    'size_id', tests.id('size', size), 'fabric_colorway_id', tests.id('colorway', colorway), 'quantity', quantity,
    'worker_id', tests.id('worker', 'sari')
  )
$$;
create function tests.issue(model text, variadic cards jsonb[]) returns integer language sql
as $$
  select count(*)::integer from public.issue_sewing_cards(tests.id('model', model), tests.today() - 1, 'medium', to_jsonb(cards))
$$;
create function tests.card(place integer) returns uuid language sql security definer
as $$ select id from public.sewing_cards where number like '%-' || lpad(place::text, 4, '0') $$;
create function tests.count_card(place integer, colors jsonb, reason text default 'Miscounted') returns void language sql
as $$
  select public.correct_sewing_card(tests.card(place), (
    select jsonb_agg(jsonb_build_object('id', tests.id('colorway', key), 'quantity', value)) from jsonb_each(colors)
  ), reason)
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select tests.cut(
  'first',
  jsonb_build_array(tests.uses('black', 14), tests.uses('white', 6), tests.uses('lining', 8)),
  jsonb_build_array(tests.pieces('black', 7), tests.pieces('black', 3, 'large'), tests.pieces('white', 5))
);
select is(tests.left_over('black-old', 'black-new', 'white', 'lining'), '{0,4,6,32}', 'the cut took its fabric');

select results_eq(
  $$ select (cut ->> 'code'), jsonb_array_length(cut -> 'usages'), cut ->> 'cutter_id', cut ->> 'main_fabric_id', cut ->> 'note'
     from public.get_cutting(tests.id('model', 'first')) as cut $$,
  $$ values ('W-001-WLF', 4, tests.id('cutter', 'wawan')::text, tests.id('fabric', 'wolfis')::text, 'First note') $$,
  'the form opens with what was recorded'
);
select is(public.get_cutting(tests.id('model', 'gone')), null, 'and with nothing for a cut that is not there');

select results_eq(
  $$ select (colorway ->> 'missing')::numeric from public.preview_cutting(
       tests.id('brand', 'a'), jsonb_build_array(tests.uses('black', 18)), product_model_id => tests.id('model', 'first')
     ) cross join jsonb_array_elements(colorways) as colorway $$,
  $$ values (0::numeric) $$, 'what the cut itself took counts as left'
);
select results_eq(
  $$ select (colorway ->> 'missing')::numeric from public.preview_cutting(
       tests.id('brand', 'a'), jsonb_build_array(tests.uses('black', 18))
     ) cross join jsonb_array_elements(colorways) as colorway $$,
  $$ values (14::numeric) $$, 'but not for another cut'
);

select lives_ok(
  $$ select tests.correct(
       'first',
       jsonb_build_array(tests.uses('black', 12), tests.uses('white', 6), tests.uses('lining', 8)),
       jsonb_build_array(tests.pieces('black', 9), tests.pieces('white', 5), tests.pieces('white', 2, 'large'))
     ) $$, 'a cutter corrects their own cut shortly after'
);
select is(tests.usages('first'), 'black-new:2 black-old:10 lining:8 white:6', 'the fabric follows');
select is(tests.left_over('black-old', 'black-new', 'white', 'lining'), '{0,6,6,32}', 'and so does what is left');
select is(tests.results('first'), '1:Size a:9 2:Large:2 2:Size a:5', 'the pieces are the corrected ones');
select is(tests.items('first'), 3, 'and stock knows only those colors and sizes');
select is(
  tests.cost('first'), (10 * 20000 + 2 * 22000 + 6 * 20000 + 8 * 10000)::numeric, 'the fabric cost follows'
);

select lives_ok(
  $$ select tests.correct(
       'first', jsonb_build_array(tests.uses('black', 12), tests.uses('white', 6), tests.uses('lining', 9)),
       jsonb_build_array(tests.pieces('black', 9), tests.pieces('white', 5), tests.pieces('white', 2, 'large')),
       'Only the lining'
     ) $$, 'one number can change alone'
);
select is(tests.changes('first'), '{"fabric_usages update Only the lining"}', 'and only that is in the history, with its reason');

select lives_ok(
  $$ select tests.correct(
       'first', jsonb_build_array(tests.takes('black', '{"black-new":8,"black-old":4}'), tests.uses('white', 12)),
       jsonb_build_array(tests.pieces('black', 9), tests.pieces('white', 7)), 'Other lots', tests.today() - 1, ' '
     ) $$, 'lots can be divided again, and a fabric can go'
);
select is(tests.usages('first'), 'black-new:8 black-old:4 white:12', 'the lots are the chosen ones');
select results_eq(
  $$ select cut_on, note from public.product_models where id = tests.id('model', 'first') $$,
  $$ values (tests.today() - 1, null::text) $$, 'the day and the note can change too'
);

select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 19)), jsonb_build_array(tests.pieces('black', 9))) $$,
  'CT003', null, 'more fabric than there is is refused'
);
select throws_ok(
  $$ select tests.correct('first', '[]', jsonb_build_array(tests.pieces('black', 9))) $$,
  'CT003', null, 'a recorded cut keeps its fabric'
);
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9)), '[]') $$, 'CT004', null, 'a cut needs pieces'
);
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9)), jsonb_build_array(tests.pieces('black', 0))) $$,
  'CT004', null, 'and not zero of them'
);
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9), tests.uses('white', 2)), jsonb_build_array(tests.pieces('black', 9))) $$,
  'CT004', null, 'every color of the main fabric needs pieces'
);
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9), tests.uses('lining', 2)), jsonb_build_array(tests.pieces('black', 9), tests.pieces('lining', 2))) $$,
  'CT004', null, 'other fabrics have none'
);
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9)), jsonb_build_array(tests.pieces('black', 9)), ' ') $$,
  'PC003', null, 'a reason is needed'
);
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9)), jsonb_build_array(tests.pieces('black', 9)), 'Day', tests.today() + 1) $$,
  'CT002', null, 'a cut is not in the future'
);

select tests.age('first');
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9)), jsonb_build_array(tests.pieces('black', 9))) $$,
  '42501', null, 'later it takes the permission to void'
);
select tests.sign_in_as('cashier_b');
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9)), jsonb_build_array(tests.pieces('black', 9))) $$,
  '42501', null, 'which a colleague needs at once'
);
select tests.sign_in_as('cashier_a');
select throws_ok($$ select public.get_cutting(tests.id('model', 'first')) $$, '42501', null, 'others do not open it');

select is(tests.issue('first', tests.bundle(4, 'black'), tests.bundle(5, 'white')), 2, 'part of the cut is with a tailor');
select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9), tests.uses('white', 12)), jsonb_build_array(tests.pieces('black', 3), tests.pieces('white', 7)), 'Counted', tests.today() - 1) $$,
  'CT007', null, 'the pieces on cards stay cut'
);
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9)), jsonb_build_array(tests.pieces('black', 9)), 'Counted', tests.today() - 1) $$,
  'CT007', null, 'and so does their color'
);
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9), tests.uses('white', 12)), jsonb_build_array(tests.pieces('black', 9), tests.pieces('white', 7)), 'Day', tests.today()) $$,
  'CT006', null, 'the day stays before the first card'
);
select lives_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9), tests.uses('white', 12)), jsonb_build_array(tests.pieces('black', 4), tests.pieces('white', 7)), 'Counted', tests.today() - 1) $$,
  'the rest can be corrected while cards are out'
);

select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.count_card(1, '{"black":0}') $$, 'KJ015', null, 'a card keeps at least a piece per color');
select throws_ok($$ select tests.count_card(1, '{"white":3}') $$, 'KJ015', null, 'and only its own colors');
select throws_ok($$ select tests.count_card(1, '{"black":3}', '') $$, 'PC003', null, 'a card needs a reason too');
select lives_ok($$ select tests.count_card(1, '{"black":6}') $$, 'a bundle that held more is counted again');
select is(tests.results('first'), '1:Size a:6 2:Size a:7', 'and the cut follows it');
select is(
  (select quantity from public.get_sewing_card(tests.card(1))), 6, 'the card shows the new number'
);
select tests.sign_in_as('no_role');
select throws_ok($$ select tests.count_card(1, '{"black":3}') $$, '42501', null, 'only the sewing room counts cards');

select tests.sign_in_as('cashier_a');
select public.void_sewing_card(tests.card(2), 'Wrong tailor');
select tests.sign_in_as('admin_a');
select lives_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9)), jsonb_build_array(tests.pieces('black', 8)), 'Counted', tests.today() - 1) $$,
  'a color whose card was voided can go'
);
select is(tests.results('first'), '1:Size a:8 2:Size a:0', 'its row stays for the voided card');
select results_eq(
  $$ select jsonb_array_length(results), pieces from public.get_product_model(tests.id('model', 'first')) $$,
  $$ values (1, 8) $$, 'but nobody sees it as cut'
);
select is(
  (select jsonb_array_length(sizes -> 0 -> 'colors') from public.get_model_to_sew(tests.id('model', 'first'))), 1,
  'nor can it be handed out'
);
select is(tests.items('first'), 1, 'nor stocked');
select lives_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9), tests.uses('white', 2)), jsonb_build_array(tests.pieces('black', 8), tests.pieces('white', 1)), 'Counted', tests.today() - 1) $$,
  'and it can come back'
);
select public.record_opening_stock(
  gen_random_uuid(), tests.id('brand', 'a'), tests.id('location', 'goods'), tests.id('model', 'first'),
  jsonb_build_array(tests.pieces('black', 1), tests.pieces('white', 1))
);
select throws_ok(
  $$ select tests.correct('first', jsonb_build_array(tests.uses('black', 9)), jsonb_build_array(tests.pieces('black', 8)), 'Counted', tests.today() - 1) $$,
  'CT008', null, 'a color that is in stock stays'
);

select tests.sign_in_as('no_role');
select tests.cut('second', jsonb_build_array(tests.uses('lining', 4)), jsonb_build_array(tests.pieces('lining', 2)), main_fabric => 'lining');
select public.void_cutting(tests.id('model', 'second'), 'Twice');
select throws_ok(
  $$ select tests.correct('second', jsonb_build_array(tests.uses('lining', 4)), jsonb_build_array(tests.pieces('lining', 3))) $$,
  'CT005', null, 'a voided cut stays as it is'
);

select * from finish();
rollback;
