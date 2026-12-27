\set ON_ERROR_STOP on
set client_min_messages = warning;
create function guide.fabric(name text, vendor text, short text, unit text, type text, variadic colors text[]) returns void language sql as $$
  select public.save_fabric(
    guide.id('fabric', name), guide.brand(), guide.id('supplier', 'Toko Kain Contoh'), guide.id('fabric type', type), vendor, name,
    short, unit::public.fabric_unit,
    (
      select jsonb_agg(jsonb_build_object(
        'id', guide.id('colorway', short || ' ' || color), 'color_id', guide.id('color', color), 'code', place::text, 'archived', false
      ) order by place)
      from unnest(colors) with ordinality as wanted (color, place)
    )
  )
$$;
create function guide.cloth(fabric text, short text, color text, quantity numeric, unit_price bigint, unit text default 'yard') returns jsonb language sql as $$
  select jsonb_build_object(
    'fabric_id', guide.id('fabric', fabric), 'colorway_id', guide.id('colorway', short || ' ' || color), 'quantity', quantity,
    'unit_price', unit_price, 'unit', unit, 'color_code', null, 'color_name', null
  )
$$;
create function guide.cut(code text, cutter text, fabric text, short text, ago integer, yards numeric, pieces integer, variadic colors text[]) returns void language sql as $$
  select public.record_cutting(
    guide.id('model', code), guide.brand(), guide.id('cutter', cutter), guide.day(ago), guide.id('fabric', fabric), short,
    (
      select jsonb_agg(jsonb_build_object('colorway_id', guide.id('colorway', short || ' ' || color), 'quantity', yards, 'unit', 'yard'))
      from unnest(colors) as color
    ),
    (
      select jsonb_agg(jsonb_build_object('colorway_id', guide.id('colorway', short || ' ' || color), 'size_id', guide.id('size', size), 'quantity', pieces))
      from unnest(colors) as color cross join unnest(array['Midi', 'Jumbo']) as size
    ),
    spreads => case when code like '%001%' then 2 end
  )
$$;
create function guide.cards(code text, level text, bundle integer, bundles integer) returns jsonb language sql as $$
  select jsonb_build_object('product_model_id', guide.id('model', code), 'wage_level', level, 'cards', (
    select jsonb_agg(jsonb_build_object('size_id', guide.id('size', size), 'fabric_colorway_id', null, 'quantity', bundle))
    from unnest(array['Midi', 'Jumbo']) as size cross join generate_series(1, bundles)
  ))
$$;
create function guide.give_cards(code text, variadic workers text[]) returns void language sql as $$
  update public.sewing_cards as cards set worker_id = guide.id('worker', workers[1 + place % cardinality(workers)])
  from (
    select id, (row_number() over (order by number))::integer - 1 as place from public.sewing_cards
    where product_model_id = guide.id('model', code)
  ) as listed
  where listed.id = cards.id
$$;
create function guide.hand_in(code text, ago integer, how_many integer default 100) returns void language plpgsql as $$
declare
  maker uuid;
begin
  for maker in
    select distinct worker_id from public.sewing_cards where product_model_id = guide.id('model', code) and handed_in_on is null
  loop
    perform public.record_hand_ins(guide.brand(), guide.day(ago), (
      select jsonb_agg(jsonb_build_object('sewing_card_id', listed.id, 'faults', '[]'::jsonb))
      from (
        select id from public.sewing_cards
        where product_model_id = guide.id('model', code) and handed_in_on is null and worker_id = maker
        order by number limit how_many
      ) as listed
    ), maker);
  end loop;
end
$$;
create function guide.pieces(code text, quantity integer) returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('product_item_id', items.id, 'quantity', quantity))
  from public.product_items as items where items.product_model_id = guide.id('model', code)
$$;
create function guide.finish(code text, ago integer, quantity integer) returns void language sql as $$
  select public.record_finishing_work(guide.id('model', code), guide.day(ago), jsonb_build_array(
    jsonb_build_object('finishing_task_id', guide.id('task', 'Buang benang'), 'worker_id', guide.id('worker', '30'), 'quantity', quantity),
    jsonb_build_object('finishing_task_id', guide.id('task', 'Setrika'), 'worker_id', guide.id('worker', '31'), 'quantity', quantity)
  ))
$$;
create function guide.set_of(code text, size text, quantity integer, price bigint, unit text default 'color_set') returns jsonb language sql as $$
  select jsonb_build_object('unit', unit, 'price', price, 'items', jsonb_agg(jsonb_build_object('product_item_id', items.id, 'quantity', quantity)))
  from public.product_items as items
  where items.product_model_id = guide.id('model', code) and items.size_id = guide.id('size', size)
$$;
create function guide.ordered(code text, size text, quantity integer) returns jsonb language sql as $$
  select jsonb_agg(jsonb_build_object('product_item_id', items.id, 'unit', 'color_set', 'quantity', quantity, 'price', null))
  from public.product_items as items
  where items.product_model_id = guide.id('model', code) and items.size_id = guide.id('size', size)
$$;

select guide.as_staff('dewi');
insert into public.wage_rates (brand_id, level, amount, effective_from)
select guide.brand(), level::public.wage_level, amount, guide.day(60)
from (values ('easy', 15000), ('medium', 20000), ('hard', 25000)) as rate (level, amount);
insert into public.finishing_rates (brand_id, finishing_task_id, amount, effective_from)
select guide.brand(), guide.id('task', name), amount, guide.day(60)
from (values ('Buang benang', 300), ('Setrika', 500), ('Lipat dan kemas', 300)) as rate (name, amount);
select public.save_cutting_rates(guide.brand(), guide.day(5), '[{"spreads": 1, "amount": 1000}, {"spreads": 2, "amount": 1500}, {"spreads": 3, "amount": 2000}]');
select public.record_opening_balances(guide.brand(), guide.day(20), jsonb_build_array(
  jsonb_build_object('cash_account_id', guide.id('account', 'bank'), 'amount', 60000000),
  jsonb_build_object('cash_account_id', guide.id('account', 'drawer'), 'amount', 500000)
));
select public.save_store_accounts(guide.id('location', 'Toko 1'), guide.id('account', 'bank'), guide.id('account', 'bank'));
select public.save_store_accounts(guide.id('location', 'Toko 2'), guide.id('account', 'bank'), guide.id('account', 'bank'));

select guide.fabric('Wolfis', 'WF 10', 'WLF', 'yard', 'Polos', 'Hitam', 'Mocca', 'Navy');
select guide.fabric('Ceruti', 'CR 20', 'CRT', 'yard', 'Polos', 'Sage', 'Maroon', 'Putih');
select guide.fabric('Brukat', 'BR 30', 'BRK', 'panel', 'Brukat', 'Putih', 'Hitam');
select guide.as_staff('budi');
select public.receive_fabrics(guide.id('purchase', 'first'), guide.brand(), guide.id('supplier', 'Toko Kain Contoh'), guide.day(15), jsonb_build_array(
  guide.cloth('Wolfis', 'WLF', 'Hitam', 160, 21000), guide.cloth('Wolfis', 'WLF', 'Mocca', 160, 21000),
  guide.cloth('Wolfis', 'WLF', 'Navy', 90, 21000), guide.cloth('Ceruti', 'CRT', 'Sage', 110, 24000), guide.cloth('Ceruti', 'CRT', 'Maroon', 110, 24000)
), 'cash', cash_account_id => guide.id('account', 'bank'));
select public.receive_fabrics(guide.id('purchase', 'second'), guide.brand(), guide.id('supplier', 'Toko Kain Contoh'), guide.day(4), jsonb_build_array(
  guide.cloth('Wolfis', 'WLF', 'Hitam', 60, 22000), guide.cloth('Brukat', 'BRK', 'Putih', 40, 35000, 'panel')
), 'credit', due_date => guide.day(-5));

select guide.as_staff('sari');
select public.save_supply(guide.id('supply', name), guide.brand(), guide.id('supply type', type), code, name, unit::public.supply_unit, minimum)
from (values
  ('Benang hitam', 'Benang', 'BN 1', 'roll', 10), ('Kancing bungkus', 'Kancing', 'KC 1', 'dozen', 5),
  ('Label Maryam', 'Label', 'LB 1', 'piece', 300)
) as supply (name, type, code, unit, minimum);
select public.buy_supplies(guide.id('purchase', 'supplies'), guide.brand(), guide.id('supplier', 'Toko Alat Contoh'), guide.day(10), jsonb_build_array(
  jsonb_build_object('supply_id', guide.id('supply', 'Benang hitam'), 'quantity', 60, 'total_price', 720000),
  jsonb_build_object('supply_id', guide.id('supply', 'Kancing bungkus'), 'quantity', 40, 'total_price', 480000),
  jsonb_build_object('supply_id', guide.id('supply', 'Label Maryam'), 'quantity', 500, 'total_price', 250000)
), 'credit', due_date => guide.day(-12));

select guide.as_staff('wawan');
select guide.cut('W-001-WLF', 'W', 'Wolfis', 'WLF', 13, 40, 12, 'Hitam', 'Mocca');
select guide.cut('H-001-CRT', 'H', 'Ceruti', 'CRT', 12, 40, 12, 'Sage', 'Maroon');
select guide.cut('W-002-WLF', 'W', 'Wolfis', 'WLF', 8, 40, 12, 'Hitam', 'Mocca');
select guide.cut('H-002-WLF', 'H', 'Wolfis', 'WLF', 3, 40, 12, 'Navy', 'Mocca');
select guide.cut('W-003-WLF', 'W', 'Wolfis', 'WLF', 1, 36, 12, 'Hitam', 'Mocca');
select guide.cut('H-003-CRT', 'H', 'Ceruti', 'CRT', 1, 36, 12, 'Sage', 'Maroon');
select public.save_work_order(guide.id('order', 'open'), guide.brand(), guide.id('cutter', 'W'), guide.day(), guide.id('fabric', 'Wolfis'),
  array[guide.id('fabric', 'Brukat')], array[guide.id('size', 'Midi'), guide.id('size', 'Jumbo')], 'P-14', 'Lengan lebih panjang 2 cm');
select public.save_doubleco_order(guide.id('order', 'doubleco'), guide.brand(), 'Hendra', guide.day(2), 'Wolfis', 'WLF', null, array['Midi', 'Jumbo'], 'P-15', level => 'medium');

select guide.as_staff('sari');
select public.record_model_supplies(guide.brand(), gen_random_uuid(), guide.day(12), jsonb_build_array(
  jsonb_build_object('product_model_id', guide.id('model', 'W-001-WLF'), 'supply_id', guide.id('supply', 'Benang hitam'), 'quantity', 4),
  jsonb_build_object('product_model_id', guide.id('model', 'W-001-WLF'), 'supply_id', guide.id('supply', 'Label Maryam'), 'quantity', 48),
  jsonb_build_object('product_model_id', guide.id('model', 'H-001-CRT'), 'supply_id', guide.id('supply', 'Label Maryam'), 'quantity', 48),
  jsonb_build_object('product_model_id', guide.id('model', 'W-002-WLF'), 'supply_id', guide.id('supply', 'Label Maryam'), 'quantity', 210)
));
select public.record_doubleco_bundles(guide.id('order', 'doubleco'), guide.day(2), '[{"size": "Midi", "quantity": 20}, {"size": "Jumbo", "quantity": 20}]');
select guide.as_staff('ratna');
select public.issue_cards_for_models(guide.brand(), guide.day(12), jsonb_build_array(guide.cards('W-001-WLF', 'medium', 12, 2), guide.cards('H-001-CRT', 'medium', 12, 2)));
select public.issue_cards_for_models(guide.brand(), guide.day(7), jsonb_build_array(guide.cards('W-002-WLF', 'medium', 12, 2)));
select public.issue_cards_for_models(guide.brand(), guide.day(2), jsonb_build_array(guide.cards('H-002-WLF', 'hard', 6, 4)));
select guide.give_cards('W-001-WLF', '12', '15');
select guide.give_cards('H-001-CRT', '15', '21');
select guide.give_cards('W-002-WLF', '12', '21');
select guide.give_cards('H-002-WLF', '12', '15');
select guide.hand_in('W-001-WLF', 9);
select guide.hand_in('H-001-CRT', 8);
select guide.hand_in('W-002-WLF', 1);
select public.record_hand_ins(guide.brand(), guide.day(), jsonb_build_array(jsonb_build_object(
  'sewing_card_id', faulty.sewing_card_id,
  'faults', jsonb_build_array(jsonb_build_object(
    'sewing_card_item_id', faulty.id, 'outcome', 'rejected', 'quantity', 1, 'reject_reason_id', guide.id('reason', 'Jahitan miring')
  ))
)))
from (
  select items.id, items.sewing_card_id
  from public.sewing_card_items as items
  join public.sewing_cards as cards on cards.id = items.sewing_card_id
  where cards.product_model_id = guide.id('model', 'H-002-WLF') and cards.worker_id = guide.id('worker', '15')
  order by cards.number, items.id
  limit 1
) as faulty;
