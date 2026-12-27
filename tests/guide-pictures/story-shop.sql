\set ON_ERROR_STOP on
set client_min_messages = warning;
select guide.as_staff('lina');
select guide.finish('W-001-WLF', 7, 48);
select guide.finish('H-001-CRT', 7, 48);
select guide.finish('W-002-WLF', 0, 20);
select public.hand_over_finished_goods(guide.id('batch', 'one'), guide.brand(), guide.id('location', 'Gudang barang jadi'), guide.pieces('W-001-WLF', 12) || guide.pieces('H-001-CRT', 12));
select guide.as_staff('agus');
select public.receive_finishing_batch(guide.id('batch', 'one'), guide.pieces('W-001-WLF', 12) || guide.pieces('H-001-CRT', 12));
select guide.as_staff('lina');
select public.hand_over_finished_goods(guide.id('batch', 'two'), guide.brand(), guide.id('location', 'Gudang barang jadi'), guide.pieces('W-002-WLF', 5));

select guide.as_staff('dewi');
select public.save_price_list(guide.brand(), (
  select jsonb_agg(jsonb_build_object('product_model_id', guide.id('model', code), 'size_id', guide.id('size', size), 'price', price))
  from (values
    ('W-001-WLF', 'Midi', 185000), ('W-001-WLF', 'Jumbo', 200000), ('H-001-CRT', 'Midi', 210000), ('H-001-CRT', 'Jumbo', 225000)
  ) as listed (code, size, price)
));
select guide.as_staff('agus');
select public.send_goods(guide.id('delivery', 'one'), guide.brand(), guide.id('location', 'Gudang barang jadi'), guide.id('location', 'Toko 1'), guide.pieces('W-001-WLF', 6) || guide.pieces('H-001-CRT', 5));
select guide.as_staff('rina');
select public.receive_goods(guide.id('delivery', 'one'), guide.pieces('W-001-WLF', 6) || guide.pieces('H-001-CRT', 5));
select guide.as_staff('agus');
select public.send_goods(guide.id('delivery', 'two'), guide.brand(), guide.id('location', 'Gudang barang jadi'), guide.id('location', 'Toko 1'), guide.pieces('H-001-CRT', 2));
select public.send_goods(guide.id('delivery', 'short'), guide.brand(), guide.id('location', 'Gudang barang jadi'), guide.id('location', 'Toko 1'), guide.pieces('W-001-WLF', 2));
select guide.as_staff('rina');
select public.receive_goods(guide.id('delivery', 'short'), (
  select jsonb_agg(piece || '{"reason": "lost"}') from jsonb_array_elements(guide.pieces('W-001-WLF', 1)) as piece
));
select guide.as_staff('agus');

select public.save_reseller(guide.id('reseller', 'Bu Ani'), guide.brand(), 'Bu Ani', 'Makassar', '0812 0000 0011', 'Jalan Contoh 11');
select public.save_reseller(guide.id('reseller', 'Pak Hadi'), guide.brand(), 'Pak Hadi', 'Medan', '0812 0000 0012', 'Jalan Contoh 12');
select public.save_sales_order(guide.id('sales order', 'sent'), guide.brand(), 'regional', guide.id('location', 'Gudang barang jadi'), guide.day(3),
  guide.ordered('W-001-WLF', 'Midi', 2), 740000, reseller_id => guide.id('reseller', 'Bu Ani'), shipping_fee => 0);
select public.pack_sales_order(guide.id('sales order', 'sent'));
select public.send_sales_order(guide.id('sales order', 'sent'), 'Kurir contoh', 'RESI-0001');
select public.save_sales_order(guide.id('sales order', 'new'), guide.brand(), 'regional', guide.id('location', 'Gudang barang jadi'), guide.day(),
  guide.ordered('H-001-CRT', 'Midi', 1), 420000, reseller_id => guide.id('reseller', 'Pak Hadi'));

select guide.as_staff('rina');
select public.record_sale(guide.id('sale', 'one'), guide.brand(), guide.id('location', 'Toko 1'), jsonb_build_array(guide.set_of('W-001-WLF', 'Midi', 1, 185000)), 'cash', 0, 400000, 'Bu Lilis');
select public.record_sale(guide.id('sale', 'two'), guide.brand(), guide.id('location', 'Toko 1'), jsonb_build_array(guide.set_of('H-001-CRT', 'Jumbo', 1, 225000)), 'transfer', 0, null);
select public.record_sale(guide.id('sale', 'three'), guide.brand(), guide.id('location', 'Toko 1'), jsonb_build_array(guide.set_of('W-001-WLF', 'Jumbo', 2, 200000)), 'qris', 20000, null);

select guide.as_staff('ratna');
select public.record_cash_advance(guide.brand(), guide.id('worker', '12'), 'advance', 300000, guide.day(6), guide.id('account', 'bank'), 'Berobat');
select public.record_cash_advance(guide.brand(), guide.id('worker', '15'), 'advance', 200000, guide.day(5), guide.id('account', 'bank'));
select public.record_pay_adjustment(guide.brand(), guide.id('worker', '21'), 'addition', 50000, 'Lembur', guide.day(1));

select guide.as_staff('maya');
select public.record_cash_entry(guide.brand(), 'money_out', guide.id('account', 'bank'), categories.id, 650000, guide.day(2), 'Token listrik')
from public.cash_categories as categories where categories.brand_id = guide.brand() and categories.name = 'Listrik dan air';
select guide.as_staff('dewi');
select public.save_salary_components(guide.brand(), guide.id('staff', person.name), date_trunc('month', guide.day())::date, jsonb_build_array(
  jsonb_build_object('kind', 'base', 'label', null, 'amount', person.amount), jsonb_build_object('kind', 'allowance', 'label', 'Makan', 'amount', 300000)
)) from (values ('rina', 2000000), ('agus', 2200000), ('budi', 2200000)) as person (name, amount);
select public.save_fixed_costs(guide.brand(), guide.day(14), 500, jsonb_build_array(
  jsonb_build_object('name', 'Gaji produksi', 'yearly_total', 120000000, 'yearly_pieces', 20000),
  jsonb_build_object('name', 'Sewa dan listrik', 'yearly_total', 40000000, 'yearly_pieces', 20000)
), true);
select guide.as_staff('rina');
select public.report_problem(guide.brand(), 'Struk keluar dua kali.', '/sales/new');
reset request.jwt.claims;
select allowed from public.begin_password_request('lina', guide.id('delivery', 'one')::text);
