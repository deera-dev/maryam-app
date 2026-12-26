import { randomUUID } from 'node:crypto'
import type { StaffRole } from '@/shared/current-staff'
import { runSql } from './run-sql'

export function addBrand() {
  const subdomain = `b${randomUUID().slice(0, 8)}`
  runSql(`
    with brand as (
      insert into public.brands (company_id, name, subdomain)
      select company_id, 'Brand Tes', '${subdomain}' from public.brands
      where subdomain = 'contoh-satu'
      returning id
    ), settings as (
      insert into public.brand_settings (brand_id) select id from brand
    ), types as (
      insert into public.fabric_types (brand_id, name) select id, 'Polos' from brand
    ), more_types as (
      insert into public.supply_types (brand_id, name) select id, 'Benang' from brand
    )
    insert into public.document_prefixes (brand_id, document_type, prefix)
    select brand.id, document.type::public.document_type, document.prefix
    from brand
    cross join (values ('delivery_note', 'SJ'), ('receipt', 'ST'), ('payment_slip', 'NT'), ('purchase', 'BL'), ('sewing_card', 'KJ'), ('stock_count', 'SO'), ('cash_advance', 'KB'), ('sales_order', 'PS'), ('order_return', 'RP'), ('cash_entry', 'KU'), ('payable_payment', 'BT'), ('finishing_batch', 'SF'), ('sales_return', 'RT'), ('cash_closing', 'TK'), ('opening_material', 'SA'), ('opening_payable', 'UL'))
      as document (type, prefix)
  `)
  return subdomain
}

export function addMaterials(subdomain: string) {
  runSql(`
    with brand as (select id from public.brands where subdomain = '${subdomain}'),
    new_supplier as (
      insert into public.suppliers (brand_id, name) select id, 'Toko Kain' from brand
    ), new_account as (
      insert into public.cash_accounts (brand_id, name, kind)
      select id, 'Rekening contoh', 'bank_account' from brand
    )
    insert into public.colors (brand_id, name)
    select brand.id, color.name from brand cross join unnest(array['Hitam', 'Putih']) as color (name)
  `)
}

export function addFabric(subdomain: string) {
  addMaterials(subdomain)
  runSql(`
    with brand as (select id from public.brands where subdomain = '${subdomain}'),
    fabric as (
      insert into public.fabrics (brand_id, supplier_id, fabric_type_id, vendor_code, name, short_code, unit)
      select brand.id, suppliers.id, fabric_types.id, 'MJF 256', 'Wolfis', 'WLF', 'yard'
      from brand
      join public.suppliers on suppliers.brand_id = brand.id
      join public.fabric_types on fabric_types.brand_id = brand.id
      returning id, brand_id
    )
    insert into public.fabric_colorways (brand_id, fabric_id, color_id, code)
    select fabric.brand_id, fabric.id, colors.id, case colors.name when 'Hitam' then '1' else '2' end
    from fabric join public.colors on colors.brand_id = fabric.brand_id
  `)
}

export function addStock(subdomain: string) {
  addFabric(subdomain)
  runSql(`
    with brand as (select id from public.brands where subdomain = '${subdomain}'),
    new_cutter as (
      insert into public.cutters (brand_id, name, initials) select id, 'Wawan', 'W' from brand
    ), new_sizes as (
      insert into public.sizes (brand_id, name, sort_order)
      select brand.id, size.name, size.place
      from brand cross join (values ('Midi', 1), ('Jumbo', 2)) as size (name, place)
    ), bought as (
      insert into public.purchases
        (brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price)
      select brand.id, 'fabric', purchase.code, suppliers.id, purchase.day::date, 'credit', '2027-12-01', 200000
      from brand
      join public.suppliers on suppliers.brand_id = brand.id
      cross join (values ('BL-1', '2026-12-01'), ('BL-2', '2026-12-20')) as purchase (code, day)
      returning id, brand_id, document_number
    )
    insert into public.fabric_lots
      (brand_id, purchase_id, fabric_id, fabric_colorway_id, code, quantity, unit_price, total_price)
    select bought.brand_id, bought.id, colorways.fabric_id, colorways.id, bought.document_number, 10, 20000, 200000
    from bought
    join public.fabric_colorways as colorways on colorways.brand_id = bought.brand_id and colorways.code = '1'
  `)
}

export function addSewer(subdomain: string) {
  runSql(`
    with brand as (select id from public.brands where subdomain = '${subdomain}'),
    rates as (
      insert into public.wage_rates (brand_id, level, amount, effective_from)
      select brand.id, 'medium', 2000, '2026-12-01' from brand
    ), reasons as (
      insert into public.reject_reasons (brand_id, name, is_sewing_fault) select id, 'Jahitan miring', true from brand
    )
    insert into public.workers (brand_id, code, name, does_sewing) select id, '29', 'Dodi Contoh', true from brand
  `)
}

export function addHandedInCard(subdomain: string) {
  runSql(`
    with model as (
      select models.id, models.brand_id, results.id as cutting_result_id, results.size_id, workers.id as worker_id
      from public.product_models as models
      join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
      join public.cutting_results as results on results.product_model_id = models.id
      join public.workers on workers.brand_id = models.brand_id and workers.does_sewing
      limit 1
    ), wages as (
      insert into public.product_model_wages (brand_id, product_model_id, level)
      select brand_id, id, 'medium' from model
    ), card as (
      insert into public.sewing_cards
        (brand_id, number, product_model_id, size_id, taken_on, worker_id, wage_rate, handed_in_on, handed_in_at)
      select brand_id, 'KJ-2612-9001', id, size_id, '2026-12-20', worker_id, 2400, '2026-12-21', now() from model
      returning id, brand_id
    )
    insert into public.sewing_card_items (brand_id, sewing_card_id, cutting_result_id, quantity)
    select card.brand_id, card.id, model.cutting_result_id, 10 from card join model using (brand_id)
  `)
}

export function addPassedPieces(subdomain: string) {
  addSewer(subdomain)
  addHandedInCard(subdomain)
  runSql(`
    with parts as (
      select parts.id, parts.brand_id, parts.sewing_card_id, parts.quantity
      from public.sewing_card_items as parts
      join public.brands on brands.id = parts.brand_id and brands.subdomain = '${subdomain}'
    ), inspection as (
      insert into public.inspections (brand_id, sewing_card_id, round, inspected_on)
      select brand_id, sewing_card_id, 1, '2026-12-22' from parts
      returning id, brand_id
    ), helper as (
      insert into public.workers (brand_id, code, name, does_sewing, does_finishing)
      select brand_id, '30', 'Rina Contoh', false, true from parts
    )
    insert into public.inspection_items (brand_id, inspection_id, sewing_card_item_id, outcome, quantity)
    select parts.brand_id, inspection.id, parts.id, 'passed', parts.quantity
    from parts join inspection using (brand_id)
  `)
}

export function addFinishingTasks(subdomain: string) {
  runSql(`
    with tasks as (
      insert into public.finishing_tasks (brand_id, name, sort_order)
      select brands.id, task.name, task.place
      from public.brands cross join (values ('Setrika', 1), ('Pasang kancing', 2)) as task (name, place)
      where brands.subdomain = '${subdomain}'
      returning id, brand_id
    )
    insert into public.finishing_rates (brand_id, finishing_task_id, amount, effective_from)
    select brand_id, id, 500, '2026-12-01' from tasks
  `)
}

export function addSupply(subdomain: string) {
  runSql(`
    with brand as (select id from public.brands where subdomain = '${subdomain}'),
    thread as (
      insert into public.supplies (brand_id, supply_type_id, name, unit)
      select brand.id, supply_types.id, 'Benang putih', 'roll'
      from brand join public.supply_types on supply_types.brand_id = brand.id
      returning id, brand_id
    ), bought as (
      insert into public.purchases
        (brand_id, kind, document_number, supplier_id, purchased_on, payment, due_date, total_price)
      select brand.id, 'supply', 'BL-3', suppliers.id, '2026-12-01', 'credit', '2027-12-01', 1440000
      from brand join public.suppliers on suppliers.brand_id = brand.id
      returning id, brand_id
    )
    insert into public.supply_lots (brand_id, purchase_id, supply_id, quantity, total_price)
    select bought.brand_id, bought.id, thread.id, 120, 1440000 from bought join thread using (brand_id)
  `)
}

type Permission = 'view_cost' | 'edit_price'

export function allow(subdomain: string, permission: Permission) {
  runSql(`
    insert into public.staff_permissions (company_id, staff_id, brand_id, permission)
    select granted.company_id, granted.staff_id, granted.brand_id, '${permission}'
    from public.staff_brand_roles as granted
    join public.brands on brands.id = granted.brand_id
    where brands.subdomain = '${subdomain}'
  `)
}

export function giveRole(subdomain: string, role: StaffRole) {
  runSql(`
    insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
    select held.company_id, held.staff_id, held.brand_id, '${role}'
    from public.staff_brand_roles as held
    join public.brands on brands.id = held.brand_id
    where brands.subdomain = '${subdomain}' and held.role = 'admin'
  `)
}

export function addPlaces(subdomain: string) {
  runSql(`
    insert into public.locations (brand_id, name, kind)
    select brands.id, place.name, place.kind::public.location_kind
    from public.brands
    cross join (values ('Gudang jadi', 'finished_goods_warehouse'), ('Toko 1', 'store')) as place (name, kind)
    where brands.subdomain = '${subdomain}'
  `)
}

export function addCut(subdomain: string) {
  addStock(subdomain)
  addPlaces(subdomain)
  runSql(`
    with brand as (select id from public.brands where subdomain = '${subdomain}'),
    period as (
      insert into public.fiscal_periods (brand_id, name, starts_on)
      select id, '2026', '2026-01-01' from brand
      returning id, brand_id
    ), model as (
      insert into public.product_models (
        brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on
      )
      select period.brand_id, period.id, cutters.id, 1, fabrics.id, 'WLF', 'W-001-WLF', '2026-12-20'
      from period
      join public.cutters on cutters.brand_id = period.brand_id
      join public.fabrics on fabrics.brand_id = period.brand_id
      returning id, brand_id, main_fabric_id
    )
    insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
    select model.brand_id, model.id, colorways.id, sizes.id, 10
    from model
    join public.fabric_colorways as colorways on colorways.fabric_id = model.main_fabric_id
    join public.sizes on sizes.brand_id = model.brand_id
  `)
}

export function addWaitingBatch(subdomain: string, codes: number) {
  addCut(subdomain)
  runSql(`
    with first as (
      select models.* from public.product_models as models
      join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
    ), more as (
      insert into public.product_models (
        brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on
      )
      select
        brand_id, fiscal_period_id, cutter_id, place, main_fabric_id, short_code,
        'W-' || lpad(place::text, 3, '0') || '-WLF', cut_on
      from first cross join generate_series(2, ${codes}) as place
      returning id, brand_id, main_fabric_id
    )
    insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
    select more.brand_id, more.id, colorways.id, sizes.id, 10
    from more
    join public.fabric_colorways as colorways on colorways.fabric_id = more.main_fabric_id
    join public.sizes on sizes.brand_id = more.brand_id;
    with batch as (
      insert into public.finishing_batches (brand_id, location_id, document_number)
      select locations.brand_id, locations.id, 'SF-2612-9001' from public.locations
      join public.brands on brands.id = locations.brand_id and brands.subdomain = '${subdomain}'
      where locations.kind = 'finished_goods_warehouse'
      returning id, brand_id
    )
    insert into public.finishing_batch_items (brand_id, finishing_batch_id, product_item_id, quantity)
    select batch.brand_id, batch.id, items.id, 10
    from batch join public.product_items as items on items.brand_id = batch.brand_id
  `)
}

export function addGoodsForSale(subdomain: string) {
  addCut(subdomain)
  runSql(`
    with priced as (
      insert into public.product_prices (brand_id, product_model_id, size_id, price)
      select models.brand_id, models.id, sizes.id, case sizes.name when 'Midi' then 100000 else 120000 end
      from public.product_models as models
      join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
      join public.sizes on sizes.brand_id = models.brand_id
    )
    insert into public.stock_movements (brand_id, product_item_id, location_id, quantity, source_type, source_id)
    select items.brand_id, items.id, locations.id, 5, 'opening_stock', gen_random_uuid()
    from public.product_items as items
    join public.brands on brands.id = items.brand_id and brands.subdomain = '${subdomain}'
    join public.locations on locations.brand_id = items.brand_id and locations.kind = 'finished_goods_warehouse'
  `)
}

export function addStore(subdomain: string) {
  addCut(subdomain)
  runSql(`
    with store as (
      select locations.id, locations.brand_id from public.locations
      join public.brands on brands.id = locations.brand_id and brands.subdomain = '${subdomain}'
      where locations.kind = 'store'
    ), drawer as (
      insert into public.cash_accounts (brand_id, name, kind, location_id)
      select brand_id, 'Laci Toko 1', 'cash_drawer', id from store
    ), prices as (
      insert into public.product_prices (brand_id, product_model_id, size_id, price)
      select models.brand_id, models.id, sizes.id, case sizes.name when 'Midi' then 250000 else 275000 end
      from store
      join public.product_models as models on models.brand_id = store.brand_id
      join public.sizes on sizes.brand_id = store.brand_id
    )
    insert into public.stock_movements (brand_id, product_item_id, location_id, quantity, source_type, source_id)
    select items.brand_id, items.id, store.id, 6, 'opening_stock', gen_random_uuid() from public.product_items as items join store using (brand_id)
  `)
}

export function addCodesForSale(subdomain: string, codes: number) {
  addStore(subdomain)
  runSql(`
    with first as (
      select models.* from public.product_models as models
      join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
    ), more as (
      insert into public.product_models (
        brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on
      )
      select
        brand_id, fiscal_period_id, cutter_id, place, main_fabric_id, short_code,
        'W-' || lpad(place::text, 3, '0') || '-WLF', cut_on
      from first cross join generate_series(2, ${codes}) as place
      returning id, brand_id, main_fabric_id
    ), prices as (
      insert into public.product_prices (brand_id, product_model_id, size_id, price)
      select more.brand_id, more.id, sizes.id, 200000
      from more join public.sizes on sizes.brand_id = more.brand_id
    )
    insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
    select more.brand_id, more.id, colorways.id, sizes.id, 10
    from more
    join public.fabric_colorways as colorways on colorways.fabric_id = more.main_fabric_id
    join public.sizes on sizes.brand_id = more.brand_id;
    insert into public.stock_movements (brand_id, product_item_id, location_id, quantity, source_type, source_id)
    select items.brand_id, items.id, locations.id, 6, 'opening_stock', gen_random_uuid()
    from public.product_items as items
    join public.product_models as models on models.id = items.product_model_id and models.sequence_number > 1
    join public.brands on brands.id = items.brand_id and brands.subdomain = '${subdomain}'
    join public.locations on locations.brand_id = items.brand_id and locations.kind = 'store'
  `)
}
