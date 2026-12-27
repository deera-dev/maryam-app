import {
  type Browser,
  type BrowserContextOptions,
  expect,
  type Page,
} from '@playwright/test'
import { runSql } from '../../run-sql'
import { expectHeading, newUsername, signUp } from '../accounts-helpers'
import { addBrand, signInAsOwnerOf } from '../brand-helpers'

const roles = {
  admin: 'admin',
  fabrics: 'fabric_warehouse',
  cutting: 'cutting',
  sewing: 'sewing',
  finishing: 'finishing',
  goods: 'distribution',
  finance: 'finance',
  cashier: 'cashier',
} as const

const longestWait = 10_000

export type Person = keyof typeof roles | 'owner'
export type Crew = Record<Person, Page>

export const save = (page: Page) => page.getByRole('button', { name: 'Simpan' }).click()

export async function hire(
  browser: Browser,
  options: BrowserContextOptions,
): Promise<Crew> {
  const subdomain = addBrand()
  const open = async () => {
    const page = await (await browser.newContext(options)).newPage()
    page.setDefaultTimeout(longestWait)
    return page
  }
  const crew: Partial<Crew> = { owner: await open() }
  await signInAsOwnerOf(crew.owner as Page, subdomain)
  for (const person of Object.keys(roles) as (keyof typeof roles)[]) {
    const page = await open()
    const username = newUsername()
    await signUp(page, username)
    runSql(`
      update public.staff set
        status = 'active', full_name = 'Staf ${person}',
        company_id = (select company_id from public.brands where subdomain = '${subdomain}')
      where username = '${username}';
      insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
      select brands.company_id, staff.id, brands.id, '${roles[person]}' from public.staff, public.brands
      where staff.username = '${username}' and brands.subdomain = '${subdomain}'
    `)
    await page.getByRole('button', { name: 'Cek lagi' }).click()
    await expectHeading(page, 'Halo')
    crew[person] = page
  }
  return crew as Crew
}

export async function letCashierIn(owner: Page) {
  await owner.goto('/staff')
  await owner.getByRole('link', { name: /Staf cashier/ }).click()
  await owner.getByText('Toko 1').click()
  await save(owner)
  await expect(owner.getByText('Tersimpan')).toBeVisible()
}
