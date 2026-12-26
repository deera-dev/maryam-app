begin;
\ir fixtures/two_brands.psql
select plan(38);

insert into public.document_prefixes (brand_id, document_type, prefix)
select tests.id('brand', name), 'sewing_card', 'KJ' from unnest(array['a', 'b']) as name;
insert into public.company_developers (company_id, staff_id) values (tests.id('company', 'main'), tests.id('staff', 'owner'));

create function tests.old_data() returns jsonb language sql as $$
  select jsonb_build_object(
    'tailors', jsonb_build_array(
      jsonb_build_object('id', tests.id('old', 'dodi'), 'code', '901', 'name', 'Dodi Example', 'phone', '0812 0000 0001', 'status', 'active', 'notes', 'With "quotes"', 'is_sample_maker', false, 'created_at', '2026-10-01T00:00:00Z'),
      jsonb_build_object('id', tests.id('old', 'sinta'), 'code', 't-9', 'name', ' Sinta Example ', 'phone', 'none', 'status', 'active', 'is_sample_maker', true, 'created_at', '2026-10-01T00:00:00Z'),
      jsonb_build_object('id', tests.id('old', 'gone'), 'code', '901', 'name', 'Gone Example', 'status', 'left', 'inactive_since', '2026-11-01T00:00:00Z', 'created_at', '2026-10-01T00:00:00Z')
    ),
    'cmt_vendors', jsonb_build_array(
      jsonb_build_object('id', tests.id('old', 'cmt'), 'code', 'cmt 9', 'name', 'Workshop Example', 'is_active', true, 'rate_s', 1200, 'rate_m', 0, 'rate_l', 3000, 'created_at', '2026-12-10T00:00:00Z')
    ),
    'wage_rates', '[{"wage_category": "S", "amount": 1100, "effective_from": "2026-01-01"}, {"wage_category": "M", "amount": 2100, "effective_from": "2026-01-01"}]'::jsonb,
    'payroll_periods', jsonb_build_array(
      jsonb_build_object('id', tests.id('week', 'first'), 'pay_on', '2026-12-05', 'status', 'locked', 'locked_at', '2026-12-05T02:00:00Z'),
      jsonb_build_object('id', tests.id('week', 'open'), 'pay_on', '2026-12-12', 'status', 'open')
    ),
    'payroll_lines', jsonb_build_array(
      jsonb_build_object('id', tests.id('slip', 'first'), 'payroll_period_id', tests.id('week', 'first'), 'tailor_id', tests.id('old', 'dodi'), 'gross_wage', 21000, 'advance_repayment', 2000, 'deduction_total', 0, 'addition_total', 15000, 'new_advance_total', 3000, 'paid_at', '2026-12-05T03:00:00Z', 'created_at', '2026-12-01T00:00:00Z'),
      jsonb_build_object('id', tests.id('slip', 'open'), 'payroll_period_id', tests.id('week', 'open'), 'tailor_id', tests.id('old', 'dodi'), 'gross_wage', 10500, 'advance_repayment', 2000, 'deduction_total', 0, 'addition_total', 1000, 'new_advance_total', 700, 'created_at', '2026-12-08T00:00:00Z')
    ),
    'payroll_additions', jsonb_build_array(
      jsonb_build_object('id', tests.id('add', 'bonus'), 'payroll_line_id', tests.id('slip', 'first'), 'kind', 'bonus', 'amount', 5000, 'notes', 'Neat', 'created_at', '2026-12-05T00:00:00Z'),
      jsonb_build_object('id', tests.id('add', 'sample'), 'payroll_line_id', tests.id('slip', 'first'), 'kind', 'other', 'amount', 10000, 'quantity', 2, 'sample_rate', 5000, 'created_at', '2026-12-05T00:00:00Z'),
      jsonb_build_object('id', tests.id('add', 'open'), 'payroll_line_id', tests.id('slip', 'open'), 'kind', 'other', 'amount', 1000, 'created_at', '2026-12-08T00:00:00Z')
    ),
    'cash_advance_entries', jsonb_build_array(
      jsonb_build_object('id', tests.id('entry', '1'), 'tailor_id', tests.id('old', 'dodi'), 'entry_type', 'opening_balance', 'amount', 20000, 'entry_on', '2026-11-28', 'created_at', '2026-11-28T00:00:00Z'),
      jsonb_build_object('id', tests.id('entry', '2'), 'tailor_id', tests.id('old', 'dodi'), 'entry_type', 'advance', 'amount', 3000, 'entry_on', '2026-12-04', 'payroll_line_id', tests.id('slip', 'first'), 'created_at', '2026-12-04T00:00:00Z'),
      jsonb_build_object('id', tests.id('entry', '3'), 'tailor_id', tests.id('old', 'dodi'), 'entry_type', 'repayment', 'amount', 2000, 'entry_on', '2026-12-05', 'payroll_line_id', tests.id('slip', 'first'), 'created_at', '2026-12-05T00:00:00Z'),
      jsonb_build_object('id', tests.id('entry', '4'), 'tailor_id', tests.id('old', 'dodi'), 'entry_type', 'advance', 'amount', 4000, 'entry_on', '2026-12-07', 'given_on', '2026-12-07', 'created_at', '2026-12-07T00:00:00Z'),
      jsonb_build_object('id', tests.id('entry', '5'), 'tailor_id', tests.id('old', 'dodi'), 'entry_type', 'advance', 'amount', 700, 'entry_on', '2026-12-08', 'payroll_line_id', tests.id('slip', 'open'), 'created_at', '2026-12-08T00:00:00Z')
    ),
    'deduction_proposals', null,
    'inspections', null,
    'fabrics', jsonb_build_array(
      jsonb_build_object('id', tests.id('old_fabric', 'wlf'), 'code', 'WLF', 'name', 'Wolfis', 'created_at', '2026-10-01T00:00:00Z'),
      jsonb_build_object('id', tests.id('old_fabric', 'dl'), 'code', 'DL', 'name', 'Short code', 'created_at', '2026-10-01T00:00:00Z'),
      jsonb_build_object('id', tests.id('old_fabric', 'lining'), 'code', null, 'name', 'Lining example', 'created_at', '2026-10-01T00:00:00Z')
    ),
    'cutters', jsonb_build_array(
      jsonb_build_object('id', tests.id('old_cutter', 'w'), 'name', 'Wati', 'is_active', true, 'created_at', '2026-10-01T00:00:00Z')
    ),
    'sizes', jsonb_build_array(
      jsonb_build_object('id', tests.id('old_size', 'a'), 'name', 'SIZE A', 'sort_order', 1, 'is_active', true, 'created_at', '2026-10-01T00:00:00Z'),
      jsonb_build_object('id', tests.id('old_size', 'new'), 'name', 'Extra', 'sort_order', 2, 'is_active', true, 'created_at', '2026-10-01T00:00:00Z'),
      jsonb_build_object('id', tests.id('old_size', 'unused'), 'name', 'Unused', 'sort_order', 3, 'is_active', true, 'created_at', '2026-10-01T00:00:00Z')
    ),
    'patterns', jsonb_build_array(jsonb_build_object('id', tests.id('pattern', 's'), 'code', 's 100')),
    'work_order_sizes', (
      select jsonb_agg(jsonb_build_object('work_order_id', tests.id('order', name), 'size_id', tests.id('old_size', size)))
      from (values ('first', 'a'), ('again', 'a'), ('short', 'new'), ('uncut', 'a'), ('uncut', 'new'), ('dropped', 'a')) as chosen (name, size)
    ),
    'work_orders', (
      select jsonb_agg(jsonb_build_object(
        'id', tests.id('order', name), 'number', number, 'ordered_on', ordered_on, 'fabric_id', tests.id('old_fabric', fabric),
        'cutter_id', tests.id('old_cutter', 'w'), 'repeat_no', repeat_no, 'created_at', ordered_on,
        'status', status, 'fabric_combination_id', tests.id('old_fabric', combined), 'pattern_id', tests.id('pattern', pattern),
        'change_status', case when change is null then 'follow_sample' else 'changed' end, 'change_notes', change,
        'additional_info', info, 'sample_photo_public_id', tests.id('order', name) || '/' || name || '.jpg'
      ))
      from (values
        ('first', 'WO_W-101 WLF', '2026-11-20', 'wlf', 1, 'done', 'lining', 's', 'Buttons', null),
        ('again', 'WO_W-101 WLF_2', '2026-11-25', 'wlf', 2, 'sewing', null, null, '', null),
        ('short', 'WO_W-102 DL', '2026-12-01', 'dl', 1, 'sewing', 'wlf', null, null, 'Ask first'),
        ('uncut', 'WO_W-103 WLF', '2026-12-07', 'wlf', 1, 'draft', 'lining', null, null, null),
        ('dropped', 'WO_W-104 WLF', '2026-12-07', 'wlf', 1, 'cancelled', null, null, null, null)
      ) as orders (name, number, ordered_on, fabric, repeat_no, status, combined, pattern, change, info)
    ),
    'work_order_items', (
      select jsonb_agg(jsonb_build_object(
        'id', tests.id('cut', name), 'work_order_id', tests.id('order', name), 'size_id', tests.id('old_size', size),
        'cut_quantity', quantity
      ))
      from (values ('first', 'a', 10), ('again', 'a', 5), ('short', 'new', 30)) as cuts (name, size, quantity)
    ),
    'sewing_cards', (
      select jsonb_agg(jsonb_build_object(
        'id', tests.id('card', number), 'number', 'KJ-' || number, 'work_order_item_id', tests.id('cut', cut),
        'tailor_id', case when maker = 'dodi' then tests.id('old', maker) end,
        'cmt_vendor_id', case when maker = 'cmt' then tests.id('old', maker) end,
        'quantity', quantity, 'taken_on', taken_on, 'wage_category', category, 'wage_rate', case category when 'S' then 1100 when 'M' then 2100 end,
        'cmt_rate', case when maker = 'cmt' then 1000 end, 'status', status, 'submitted_on', submitted_on, 'submitted_at', submitted_on,
        'submitted_incomplete', note is not null, 'remaining_notes', note, 'remaining_delivered_on', null,
        'payroll_line_id', tests.id('slip', slip), 'print_count', 1, 'created_at', '2026-12-01T00:00:00Z'
      ))
      from (values
        ('2611-0007', 'first', 'dodi', 10, '2026-12-02', 'M', 'paid', '2026-12-01', 'first', null),
        ('2612-0001', 'again', 'dodi', 5, '2026-12-06', 'M', 'submitted', '2026-12-08', 'open', 'One missing'),
        ('2612-0002', 'short', 'cmt', 10, '2026-12-05', 'S', 'submitted', '2026-12-08', null, null),
        ('2612-0003', 'short', null, 12, '2026-12-08', 'S', 'taken', null, null, null),
        ('2612-0040', 'short', null, 99, '2026-12-08', 'S', 'cancelled', null, null, null)
      ) as cards (number, cut, maker, quantity, taken_on, category, status, submitted_on, slip, note)
    )
  )
$$;
create function tests.move(keep boolean, data jsonb default tests.old_data(), brand text default 'a') returns public.move_result language sql
as $$ select public.move_doubleco(tests.id('brand', brand), data, keep) $$;
create function tests.problems(data jsonb) returns setof text language sql
as $$ select concat_ws(' ', problem ->> 'kind', problem ->> 'name') from jsonb_array_elements((tests.move(false, data)).problems) as problem $$;
create function tests.edited(part text, place integer, changes jsonb) returns jsonb language sql
as $$ select jsonb_set(old, array[part, place::text], (old -> part -> place) || changes) from tests.old_data() as old $$;

grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('admin_a');
select throws_ok($$ select tests.move(false) $$, '42501', null, 'an admin cannot move old data');

select tests.sign_in_as('owner');
select results_eq(
  $$ select problems, moved, left_behind from tests.move(false) $$,
  $$ values (
    '[]'::jsonb,
    '{"workers": 3, "models": 3, "work_orders": 4, "uncut_orders": 1, "cards": 4, "cards_at_sewers": 1, "slips": 1, "adjustments": 3, "cash_advances": 5}'::jsonb,
    '{"cancelled_orders": 1, "cancelled_cards": 1, "inspections": 0, "undecided_deductions": 0}'::jsonb
  ) $$,
  'a trial tells what would move'
);
select is_empty($$ select id from public.workers where brand_id = tests.id('brand', 'a') $$, 'and keeps nothing');

select results_eq(
  $$ select tests.problems(tests.edited('payroll_lines', 0, '{"advance_repayment": 99999}')) $$,
  array['below_zero 2026-12-05 901']::text[],
  'a slip below zero is found'
);
select results_eq(
  $$ select tests.problems(tests.edited('payroll_lines', 0, '{"gross_wage": 21001}')) $$,
  array['slip_differs 2026-12-05 901']::text[],
  'a wage that is one rupiah off is found'
);
select results_eq(
  $$ select tests.problems(tests.edited('work_order_items', 0, '{"cut_quantity": 9}')) $$,
  array['more_cards_than_cut WO_W-101 WLF']::text[],
  'more cards than cut pieces are found'
);
select results_eq(
  $$ select tests.problems(tests.edited('work_orders', 0, '{"number": "101"}')) $$,
  array['order_number 101']::text[],
  'a number that cannot be read is found'
);
select results_eq(
  $$ select tests.problems(tests.edited('work_orders', 1, '{"number": "WO_W-101 WLF", "repeat_no": 1}')) $$,
  array['order_twice WO_W-101 WLF']::text[],
  'a cut number that is used twice is found'
);
select results_eq(
  $$ select tests.problems(tests.old_data() || '{"work_order_sizes": []}') $$,
  array['order_sizes WO_W-103 WLF']::text[],
  'a work order without sizes is found'
);
select results_eq(
  $$ select tests.problems(tests.edited('sewing_cards', 3, '{"wage_rate": 1500}')) $$,
  array['card_wage_differs KJ-2612-0003']::text[],
  'a card with a wage of its own is found'
);
reset role;
insert into public.workers (id, brand_id, code, name) values (tests.id('worker', 'new'), tests.id('brand', 'a'), 'T-9', 'Someone else');
select tests.sign_in_as('owner');
select results_eq(
  $$ select tests.problems(tests.old_data()) $$, array['worker_code_taken T-9']::text[], 'a code in use is found'
);
reset role;
update public.workers set archived_at = now() where id = tests.id('worker', 'new');
select tests.sign_in_as('owner');

select is((tests.move(true)).problems, '[]'::jsonb, 'the owner who is the developer moves everything');

select results_eq(
  $$ select concat_ws('|', code, name, phone, note, makes_samples, archived_at is null) from public.workers
     where name like '%Example' order by name $$,
  array['901|Dodi Example|0812 0000 0001|With "quotes"|f|t', '901|Gone Example|f|f', 'T-9|Sinta Example|t|t'],
  'workers come along, the ones who left as archived'
);
select results_eq(
  $$ select concat_ws('|', level, amount, sewing_workshop_id is null, effective_from) from public.wage_rates
     where brand_id = tests.id('brand', 'a') order by sewing_workshop_id nulls first, level, effective_from $$,
  array['easy|1100|t|2026-01-01', 'medium|2100|t|2026-01-01', 'easy|1000|f|2026-12-05', 'easy|1200|f|2026-12-10', 'hard|3000|f|2026-12-10'],
  'wage rates and prices come along'
);
select results_eq(
  $$ select concat_ws('|', models.code, models.cut_on, models.note, sizes.name, results.quantity)
     from public.product_models as models
     join public.cutting_results as results on results.product_model_id = models.id
     join public.sizes on sizes.id = results.size_id
     where models.brand_id = tests.id('brand', 'a') order by models.code $$,
  array[
    'W-101-WLF|2026-11-20|Dari Doubleco: WO_W-101 WLF (20-11-2026)|Size a|10',
    'W-101-WLF_2|2026-11-25|Dari Doubleco: WO_W-101 WLF_2 (25-11-2026)|Size a|5',
    'W-102-DLX|2026-12-01|Dari Doubleco: WO_W-102 DL (01-12-2026)|Extra|30'
  ],
  'a repeated cut keeps a code of its own, and a size that exists is used'
);
select results_eq(
  $$ select concat_ws('|', listed.code, listed.status, shown.ordered_on, shown.pattern_code, shown.change_note, shown.note,
       (select string_agg(chosen ->> 'name', '+') from jsonb_array_elements(shown.combinations) as chosen),
       (select string_agg(chosen ->> 'name', '+') from jsonb_array_elements(shown.sizes) as chosen),
       (select code from public.product_models where id = shown.product_model_id))
     from public.list_work_orders(tests.id('brand', 'a'), sort => 'code') as listed
     cross join lateral public.get_work_order(listed.id) as shown $$,
  array[
    'W-101-WLF|cut|2026-11-20|S 100|Buttons|Lining example|Size a|W-101-WLF',
    'W-101-WLF_2|cut|2026-11-25|Ada perubahan|Size a|W-101-WLF_2',
    'W-102-DLX|cut|2026-12-01|Ask first|Wolfis|Extra|W-102-DLX',
    'W-103-WLF|uncut|2026-12-07|Lining example|Size a+Extra'
  ],
  'work orders come along, tied to their cut'
);
select results_eq(
  $$ select concat_ws('|', short_code, name) from public.fabrics where name = 'Lining example' $$,
  array['LNN|Lining example'],
  'a fabric without a code gets one, once'
);
select is(
  public.preview_work_order_code(
    tests.id('brand', 'a'), (select id from public.cutters where initials = 'W' and brand_id = tests.id('brand', 'a')),
    (select id from public.fabrics where short_code = 'WLF' and brand_id = tests.id('brand', 'a'))
  ),
  'W-104-WLF', 'the next number comes after the work order that is still uncut'
);
select results_eq(
  $$ select tests.problems(tests.old_data()) as problem intersect select 'order_taken W-103-WLF' $$,
  array['order_taken W-103-WLF']::text[], 'a work order number that exists is found'
);
reset role;
select results_eq(
  $$ select concat_ws('|', number, quantity, taken_on, maker_code, wage_rate, status) from private.sewing_card_details
     where brand_id = tests.id('brand', 'a') order by number $$,
  array[
    'KJ-2611-0007|10|2026-12-01|901|2100|handed_in', 'KJ-2612-0001|5|2026-12-06|901|2100|incomplete',
    'KJ-2612-0002|10|2026-12-05|CMT 9|1000|handed_in', 'KJ-2612-0003|12|2026-12-08|1100|at_sewer'
  ],
  'cards keep their number, sewer and wage'
);
select tests.sign_in_as('owner');
select results_eq(
  $$ select number from public.list_cards_to_inspect(tests.id('brand', 'a')) $$,
  array['KJ-2612-0001', 'KJ-2612-0002'], 'cards that were paid before the move need no inspection'
);
select results_eq(
  $$ select concat_ws('|', pays_on, document_number, sewing_wage, transfer_amount, balance_after, paid_on)
     from public.wage_payments where brand_id = tests.id('brand', 'a') $$,
  array['2026-12-05|DOUBLECO-261205-001|21000|37000|21000|2026-12-05'],
  'a locked week becomes a paid slip'
);
select results_eq(
  $$ select concat_ws('|', status, sewing_wage, additions, new_advances, repayment, transfer_amount)
     from public.list_payroll(tests.id('brand', 'a'), '2026-12-12') $$,
  array['open|10500|1000|700|2000|10200'],
  'the open week counts the same as in Doubleco'
);
select results_eq(
  $$ select concat_ws('|', direction, amount, reason, occurred_on, wage_payment_id is not null) from public.pay_adjustments
     where brand_id = tests.id('brand', 'a') order by amount $$,
  array['addition|1000|Tambahan|2026-12-08|f', 'addition|5000|Bonus Neat|2026-12-05|t', 'addition|10000|Sampel 2 × Rp 5.000|2026-12-05|t'],
  'additions say what they were for'
);
select results_eq(
  $$ select concat_ws('|', kind, amount, note, wage_payment_id is not null) from public.cash_advance_movements
     where brand_id = tests.id('brand', 'a') order by occurred_on $$,
  array['opening|20000|f', 'advance|3000|t', 'repayment|2000|t', 'opening|4000|Diserahkan langsung|f', 'advance|700|f'],
  'an advance that was handed over is not paid again'
);
select is(
  (select balance from public.get_cash_advance(tests.id('brand', 'a'), tests.id('old', 'dodi'))), 25700::bigint,
  'the balance is the same'
);
select is_empty(
  $$ select id from public.cash_movements where brand_id = tests.id('brand', 'a') $$, 'no money moves in Maryam'
);
select results_eq(
  $$ select number from public.issue_sewing_cards(
       tests.id('order', 'short'), '2026-12-09', 'easy',
       jsonb_build_array(jsonb_build_object('size_id', (select id from public.sizes where name = 'Extra'), 'quantity', 1))
     ) $$,
  $$ values ('KJ-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMM') || case
       when to_char(now() at time zone 'Asia/Jakarta', 'YYMM') = '2612' then '-0004' else '-0001' end) $$,
  'new cards continue after the moved ones'
);
select results_eq(
  $$ select distinct problem ->> 'kind' from jsonb_array_elements((tests.move(true)).problems) as problem where problem ->> 'kind' = 'moved_before' $$,
  array['moved_before'], 'a second move is refused'
);
select throws_ok($$ select tests.move(false, brand => 'c') $$, '42501', null, 'another company is out of reach');
select isnt_empty(
  $$ select id from public.audit_log where reason = 'Pindahan dari Doubleco' and brand_id = tests.id('brand', 'a') $$,
  'the history says where it came from'
);


reset role;
create function tests.store_photo(place text, photo text) returns void language sql as $$
  insert into storage.objects (bucket_id, name)
  select 'product-photos', concat_ws('/', tests.id('brand', 'a'), tests.id('order', place), tests.id('photo', photo), width || '.jpg')
  from unnest(array['large', 'small']) as width
$$;
grant execute on function tests.store_photo(text, text) to authenticated;
select tests.sign_in_as('owner');
select results_eq(
  $$ select code || ' ' || file_name from public.list_missing_sample_photos(tests.id('brand', 'a')) $$,
  array['W-101-WLF first.jpg', 'W-101-WLF_2 again.jpg', 'W-102-DLX short.jpg', 'W-103-WLF uncut.jpg'],
  'work orders tell which old photo is theirs'
);
select throws_ok(
  $$ select public.add_old_sample_photo(tests.id('order', 'first'), tests.id('photo', 'first')) $$, 'PD001', null,
  'a photo has to be stored first'
);
select lives_ok(
  $$ select tests.store_photo('first', 'first'), tests.store_photo('uncut', 'uncut') $$,
  'the owner may store photos, cut or not'
);
select public.add_old_sample_photo(tests.id('order', name), tests.id('photo', name)) from unnest(array['first', 'uncut']) as name;
select results_eq(
  $$ select orders.code || ' ' || coalesce((orders.photo_path = models.photo_path)::text, 'uncut')
     from public.work_orders as orders left join public.product_models as models on models.work_order_id = orders.id
     where orders.photo_path is not null order by orders.code $$,
  array['W-101-WLF true', 'W-103-WLF uncut'],
  'the photo is on the work order and its product'
);
select is(
  (select count(*) from public.list_missing_sample_photos(tests.id('brand', 'a'))), 2::bigint, 'and is no longer missing'
);
select tests.sign_in_as('admin_a');
select is_empty(
  $$ select * from public.list_missing_sample_photos(tests.id('brand', 'a')) $$, 'others do not see what is missing'
);
select throws_ok(
  $$ select public.add_old_sample_photo(tests.id('order', 'short'), tests.id('photo', 'first')) $$, '42501', null,
  'nor add old photos'
);

select * from finish();
rollback;
