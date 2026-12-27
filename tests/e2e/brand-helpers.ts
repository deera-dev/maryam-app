import type { Page } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectHeading, newUsername, signUp } from './accounts-helpers'

export * from '../sample-brand'

export async function signInAsCashier(page: Page, subdomain: string) {
  const username = await signInAsAdmin(page, subdomain, 'cashier')
  runSql(`
    insert into public.staff_locations (company_id, staff_id, brand_id, location_id)
    select staff.company_id, staff.id, locations.brand_id, locations.id
    from public.staff, public.locations
    join public.brands on brands.id = locations.brand_id
    where staff.username = '${username}' and brands.subdomain = '${subdomain}' and locations.kind = 'store'
  `)
}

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
  return username
}

export async function signInAsOwnerOf(page: Page, subdomain: string) {
  const username = newUsername()
  await signUp(page, username)
  runSql(`
    with company as (insert into public.companies (name) values ('${subdomain}') returning id),
    moved as (
      update public.brands set company_id = company.id from company
      where brands.subdomain = '${subdomain}'
    )
    update public.staff set company_id = company.id from company where staff.username = '${username}';
    select private.make_owner('${username}')
  `)
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Halo')
}
