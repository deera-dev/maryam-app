import type { Page } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectHeading, newUsername, signUp } from './accounts-helpers'

export function addBrand() {
  const subdomain = newUsername()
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
    cross join (values ('delivery_note', 'SJ'), ('receipt', 'ST'), ('payment_slip', 'NT'), ('purchase', 'BL'))
      as document (type, prefix)
  `)
  return subdomain
}

export async function signInAsAdmin(page: Page, subdomain: string) {
  const username = newUsername()
  await signUp(page, username)
  runSql(`
    update public.staff set status = 'active' where username = '${username}';
    insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
    select brands.company_id, staff.id, brands.id, 'admin' from public.staff, public.brands
    where staff.username = '${username}' and brands.subdomain = '${subdomain}'
  `)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Beranda')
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

export function allowSeeingCosts(subdomain: string) {
  runSql(`
    insert into public.staff_permissions (company_id, staff_id, brand_id, permission)
    select granted.company_id, granted.staff_id, granted.brand_id, 'view_cost'
    from public.staff_brand_roles as granted
    join public.brands on brands.id = granted.brand_id
    where brands.subdomain = '${subdomain}'
  `)
}
