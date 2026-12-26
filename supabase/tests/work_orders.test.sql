begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
select plan(61);

insert into public.staff_brand_roles (company_id, staff_id, brand_id, role) values
  (tests.id('company', 'main'), tests.id('staff', 'finance_a_b'), tests.id('brand', 'a'), 'sewing');

create function tests.order(
  name text, sizes text[] default '{a}', cutter text default 'wawan', fabric text default 'wolfis',
  combinations text[] default '{}', pattern text default null, change text default null, photo text default null,
  short_code text default null, ordered_on date default tests.today(), brand text default 'a'
) returns text language sql
as $$
  select public.save_work_order(
    tests.id('order', name), tests.id('brand', brand), tests.id('cutter', cutter), ordered_on, tests.id('fabric', fabric),
    array(select tests.id('fabric', wanted) from unnest(combinations) as wanted),
    array(select tests.id('size', wanted) from unnest(sizes) as wanted),
    pattern, change, ' Sew it by hand ', photo, short_code
  )
$$;
create function tests.cut_order(
  model text, ordered text, usages jsonb, results jsonb, cutter text default 'wawan', main_fabric text default 'wolfis'
) returns text language sql
as $$
  select public.record_cutting(
    tests.id('model', model), tests.id('brand', 'a'), tests.id('cutter', cutter), tests.today(),
    tests.id('fabric', main_fabric), 'XXX', usages, results, null, work_order_id => tests.id('order', ordered)
  )
$$;
create function tests.orders(
  search text default '', only_statuses public.work_order_status[] default '{}', only_cutter_ids uuid[] default '{}',
  only_fabric_ids uuid[] default '{}', only_size_ids uuid[] default '{}', only_changed boolean default null,
  ordered_from date default null, ordered_until date default null, sort public.work_order_sort default 'uncut_first'
) returns text[] language sql
as $$
  select array(select code from public.list_work_orders(
    tests.id('brand', 'a'), search, only_statuses, only_cutter_ids, only_fabric_ids, only_size_ids, only_changed,
    ordered_from, ordered_until, sort
  ))
$$;
create function tests.photo(brand text, name text) returns text language sql
as $$ select concat_ws('/', tests.id('brand', brand), tests.id('order', name), tests.id('photo', name)) $$;
create function tests.store_photo(path text, variadic widths text[]) returns void language sql
as $$
  insert into storage.objects (bucket_id, name)
  select 'product-photos', path || '/' || width || '.jpg' from unnest(widths) as width
$$;
create function tests.age(name text, age interval) returns void language sql security definer
as $$
  update public.work_orders set created_at = created_at - age where id = tests.id('order', name);
  update public.product_models set created_at = created_at - age where id = tests.id('model', name);
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('no_role');
select is(
  public.preview_work_order_code(tests.id('brand', 'a'), tests.id('cutter', 'wawan'), tests.id('fabric', 'wolfis')),
  'W-001-WLF', 'the code is known before saving'
);
select is(
  tests.order('first', '{a,large}', combinations => '{lining,lace,wolfis}', pattern => ' ab 12 ', change => ' Longer sleeves '),
  'W-001-WLF', 'a work order gets the next model code'
);
select results_eq(
  $$ select code, status::text, cutter_name, main_fabric_name, pattern_code, change_note, note, period_name, created_by_name
     from public.get_work_order(tests.id('order', 'first')) $$,
  $$ values (
    'W-001-WLF', 'uncut', 'Wawan', 'MJF 256 Wolfis', 'AB 12', 'Longer sleeves', 'Sew it by hand',
    to_char(tests.today(), 'YYYY'), 'no_role'
  ) $$, 'and keeps what was typed'
);
select results_eq(
  $$ select array(select value ->> 'name' from jsonb_array_elements(sizes)), array(select value ->> 'name' from jsonb_array_elements(combinations))
     from public.get_work_order(tests.id('order', 'first')) $$,
  $$ values ('{Size a,Large}'::text[], '{Lace,Lining}'::text[]) $$, 'sizes in their order, and the other fabrics without the main one'
);
select is(tests.order('second', cutter => 'rudi', short_code => 'ren'), 'R-001-REN', 'another cutter has numbers of their own, and a short code can be typed');
select is(
  tests.cut('loose', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1))),
  'W-002-WLF', 'a cut without a work order takes the number after it'
);
select is(tests.order('third'), 'W-003-WLF', 'and the next work order the number after that');
select is(tests.order('third', cutter => 'rudi'), 'R-002-WLF', 'another cutter means another number');
select is(tests.order('third', cutter => 'rudi', fabric => 'lining'), 'R-002-LNG', 'another fabric keeps the number');
select is(
  public.preview_work_order_code(
    tests.id('brand', 'a'), tests.id('cutter', 'rudi'), tests.id('fabric', 'lining'), 'abc', tests.id('order', 'third')
  ), 'R-002-ABC', 'also while it is being typed'
);
select is(tests.order('fourth'), 'W-003-WLF', 'the number it left is free again');

select throws_ok($$ select tests.order('x', '{}') $$, 'WO003', null, 'a work order needs a size');
select throws_ok($$ select tests.order('x', '{b}') $$, '23503', null, 'of its own brand');
select throws_ok($$ select tests.order('x', cutter => 'b') $$, '42501', null, 'a cutter of another brand is refused');
select throws_ok($$ select tests.order('x', fabric => 'b') $$, '42501', null, 'so is a fabric');
select throws_ok($$ select tests.order('x', combinations => '{b}') $$, '23503', null, 'also as a combination');
select throws_ok($$ select tests.order('x', brand => 'b', cutter => 'b', fabric => 'b', sizes => '{b}') $$, '42501', null, 'and the other brand itself');
select throws_ok($$ select tests.order('x', short_code => 'ab') $$, '23514', null, 'a short code has three letters');

select tests.store_photo(tests.photo('a', 'first'), 'large', 'small');
select tests.store_photo(tests.photo('a', 'second'), 'large');
select throws_ok(
  $$ select tests.store_photo(tests.photo('b', 'first'), 'large') $$, '42501', null, 'photos of another brand are refused'
);
select throws_ok(
  $$ select tests.store_photo(concat_ws('/', tests.id('brand', 'a'), tests.id('model', 'loose'), tests.id('photo', 'x')), 'large') $$,
  '42501', null, 'and the photo of a product stays with those who may change it'
);
select throws_ok(
  $$ select tests.order('second', cutter => 'rudi', photo => tests.photo('a', 'second')) $$, 'PD001', null, 'half a photo is refused'
);
select throws_ok(
  $$ select tests.order('second', cutter => 'rudi', photo => tests.photo('b', 'first')) $$, '42501', null, 'so is one of another brand'
);
select is(
  tests.order('first', '{a}', combinations => '{lining}', pattern => 'AB 12', photo => tests.photo('a', 'first')),
  'W-001-WLF', 'a work order can be changed before the cut'
);
select results_eq(
  $$ select jsonb_array_length(sizes), jsonb_array_length(combinations), change_note, photo_path = tests.photo('a', 'first')
     from public.get_work_order(tests.id('order', 'first')) $$,
  $$ values (1, 1, null::text, true) $$, 'what was taken out is gone'
);
select results_eq(
  $$ select public.list_pattern_codes(tests.id('brand', 'a')) $$, $$ values ('AB 12') $$, 'used pattern codes are offered again'
);

select tests.age('first', '4 minutes'), tests.age('second', '3 minutes'), tests.age('third', '2 minutes'), tests.age('fourth', '1 minute');
select throws_ok(
  $$ select tests.cut_order('x', 'first', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1)), 'rudi') $$,
  'WO005', null, 'the cutter is the one on the work order'
);
select throws_ok(
  $$ select tests.cut_order('x', 'first', jsonb_build_array(tests.uses('lining', 1)), jsonb_build_array(tests.pieces('lining', 1)), main_fabric => 'lining') $$,
  'WO005', null, 'and so is the main fabric'
);
select is(
  tests.cut_order(
    'first', 'first', jsonb_build_array(tests.uses('white', 5), tests.uses('lining', 8)), jsonb_build_array(tests.pieces('white', 4))
  ), 'W-001-WLF', 'the cut keeps the code of its work order'
);
select results_eq(
  $$ select short_code, photo_path = tests.photo('a', 'first') from public.product_models where id = tests.id('model', 'first') $$,
  $$ values ('WLF', true) $$, 'and its photo'
);
select results_eq(
  $$ select status::text, product_model_id from public.get_work_order(tests.id('order', 'first')) $$,
  $$ values ('cut', tests.id('model', 'first')) $$, 'and the work order leads to the cut'
);
select is(tests.left_over('white', 'lining'), '{6,32}', 'the fabric goes down as with any cut');
select throws_ok(
  $$ select tests.cut_order('x', 'first', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1))) $$,
  'WO002', null, 'a work order is cut once'
);
select throws_ok($$ select tests.order('first') $$, 'WO002', null, 'and stays as it is after that');
select throws_ok($$ select public.void_work_order(tests.id('order', 'first'), 'Wrong') $$, 'WO002', null, 'nor can it be voided');
select public.void_cutting(tests.id('model', 'first'), 'Wrong color');
select is(tests.orders(only_statuses => '{uncut}'), '{W-003-WLF,R-002-LNG,R-001-REN,W-001-WLF}', 'voiding the cut opens the work order again');
select is(tests.order('fifth'), 'W-004-WLF', 'which still holds its number');
select is(
  tests.cut_order('again', 'first', jsonb_build_array(tests.uses('white', 6)), jsonb_build_array(tests.pieces('white', 5))),
  'W-001-WLF', 'so the next cut has the code on the card'
);

select tests.sign_in_as('admin_a');
select throws_ok(
  $$ select public.record_past_model(
       tests.id('model', 'past'), tests.id('brand', 'a'), tests.id('cutter', 'wawan'), 3, tests.id('fabric', 'wolfis'), tests.today()
     ) $$, 'WO004', null, 'an old code cannot take the number of a work order'
);
select tests.sign_in_as('no_role');
select throws_ok($$ select public.void_work_order(tests.id('order', 'fourth'), ' ') $$, 'PC003', null, 'voiding needs a reason');
select public.void_work_order(tests.id('order', 'fourth'), 'Not needed');
select throws_ok($$ select public.void_work_order(tests.id('order', 'fourth'), 'Again') $$, 'WO001', null, 'and happens once');
select throws_ok($$ select tests.order('fourth') $$, 'WO001', null, 'a voided work order is closed');
select is(tests.order('sixth', change => 'Shorter', pattern => 'ZZ', ordered_on => tests.today() - 1), 'W-003-WLF', 'its number goes to the next one');

select is(tests.orders(), '{W-004-WLF,R-002-LNG,R-001-REN,W-003-WLF,W-001-WLF}', 'uncut work orders come first, the newest on top');
select is(tests.orders(sort => 'oldest'), '{W-003-WLF,W-001-WLF,R-001-REN,R-002-LNG,W-004-WLF}', 'or the oldest');
select is(tests.orders(sort => 'code'), '{R-001-REN,R-002-LNG,W-001-WLF,W-003-WLF,W-004-WLF}', 'or by code');
select is(tests.orders('zz'), '{W-003-WLF}', 'they are found by pattern');
select is(tests.orders('rudi', only_fabric_ids => array[tests.id('fabric', 'lining')]), '{R-002-LNG}', 'by cutter and fabric');
select is(tests.orders(only_changed => true), '{W-003-WLF}', 'by a change from the sample');
select is(tests.orders(only_statuses => '{cut,voided}', sort => 'code'), '{W-001-WLF,W-003-WLF}', 'and by status');
select is(tests.orders(ordered_until => tests.today() - 1), '{W-003-WLF}', 'or by day');
select results_eq(
  $$ select code from public.list_work_orders(tests.id('brand', 'a'), page_size => 1, after_id => tests.id('order', 'fifth')) $$,
  $$ values ('R-002-LNG') $$, 'the next page goes on after the last row'
);
select results_eq(
  $$ select kind::text, amount from public.my_waiting_work(tests.id('brand', 'a')) $$,
  $$ values ('uncut_work_order', 4) $$, 'work orders wait to be cut'
);
select results_eq(
  $$ select kind::text, title, detail from public.search_everything(tests.id('brand', 'a'), 'ab 12') $$,
  $$ values ('work_order', 'W-001-WLF', 'MJF 256 Wolfis · Wawan') $$, 'and are found from the search'
);
select is(
  (select array_agg(distinct source_table || ' ' || action::text)
   from public.list_record_history('work_orders', tests.id('order', 'first'))),
  '{"work_order_combinations create","work_order_combinations delete","work_order_sizes create","work_order_sizes delete","work_orders create","work_orders update"}',
  'the history holds every change'
);

reset role;
update public.work_orders set repeat_number = 2 where id = tests.id('order', 'sixth');
select tests.sign_in_as('no_role');
select is(tests.order('sixth', pattern => 'ZZ'), 'W-003-WLF_2', 'a repeated work order keeps its ending');
select is(
  tests.cut_order('repeat', 'sixth', jsonb_build_array(tests.uses('white', 1)), jsonb_build_array(tests.pieces('white', 1))),
  'W-003-WLF_2', 'also when it is cut'
);
select is(
  (select repeat_number from public.product_models where id = tests.id('model', 'repeat')), 2, 'and the product knows it'
);

select tests.sign_in_as('finance_a_b');
select isnt_empty($$ select * from public.get_work_order(tests.id('order', 'first')) $$, 'sewing reads work orders');
select throws_ok($$ select tests.order('first') $$, '42501', null, 'but do not change them');
select tests.sign_in_as('cashier_a');
select throws_ok($$ select tests.orders() $$, '42501', null, 'a cashier does not see them');
select is_empty('select id from public.work_orders', 'at all');

select * from finish();
rollback;
