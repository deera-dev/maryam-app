import type { Page } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectHeading, newUsername, signUp } from './accounts-helpers'

export * from '../sample-brand'

export async function signInAsAdmin(page: Page, subdomain: string, role = 'admin') {
  const username = newUsername()
  await signUp(page, username)
  runSql(`
    update public.staff set status = 'active' where username = '${username}';
    insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
    select brands.company_id, staff.id, brands.id, '${role}' from public.staff, public.brands
    where staff.username = '${username}' and brands.subdomain = '${subdomain}'
  `)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Halo')
}
