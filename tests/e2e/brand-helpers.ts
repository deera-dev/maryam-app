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
