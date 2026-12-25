import type { Page } from '@playwright/test'
import {
  expectHeading,
  linkFromEmail,
  newUsername,
  runSql,
  signUp,
} from './accounts-helpers'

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
    )
    insert into public.document_prefixes (brand_id, document_type, prefix)
    select brand.id, document.type::public.document_type, document.prefix
    from brand
    cross join (values ('delivery_note', 'SJ'), ('receipt', 'ST'), ('payment_slip', 'NT'))
      as document (type, prefix)
  `)
  return subdomain
}

export async function signInAsAdmin(page: Page, subdomain: string) {
  const username = newUsername()
  await signUp(page, username)
  await page.goto(await linkFromEmail(`${username}@example.test`, 'signup'))
  await expectHeading(page, 'Menunggu disetujui')
  runSql(`
    update public.staff set status = 'active' where username = '${username}';
    insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
    select brands.company_id, staff.id, brands.id, 'admin' from public.staff, public.brands
    where staff.username = '${username}' and brands.subdomain = '${subdomain}'
  `)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Beranda')
}
