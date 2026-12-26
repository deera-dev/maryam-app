import { randomUUID } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { runSql } from '../run-sql'
import {
  approve,
  expectHeading,
  expectToFit,
  newUsername,
  signUp,
} from './accounts-helpers'
import { addBrand, addCut } from './brand-helpers'

const picture = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

function addOldOrders(subdomain: string) {
  const names = [randomUUID(), randomUUID()]
  runSql(`
    with places as (
      select models.brand_id, models.fiscal_period_id, models.cutter_id, models.main_fabric_id, models.short_code, sizes.id as size_id
      from public.product_models as models
      join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
      join public.sizes on sizes.brand_id = models.brand_id and sizes.name = 'Midi'
    ), orders as (
      insert into public.work_orders
        (brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, ordered_on)
      select brand_id, fiscal_period_id, cutter_id, place, main_fabric_id, short_code, 'W-00' || place || '-WLF', '2026-12-20'
      from places cross join unnest(array[2, 3]) as place
      returning id, brand_id, sequence_number
    ), sizes as (
      insert into public.work_order_sizes (brand_id, work_order_id, size_id)
      select orders.brand_id, orders.id, places.size_id from orders cross join places
    )
    insert into private.old_sample_photos (work_order_id, brand_id, file_name)
    select id, brand_id, (array['${names.join("','")}'])[sequence_number - 1] || '.jpg' from orders
  `)
  return names
}

function moveToOwnCompany(subdomain: string, username: string) {
  runSql(`
    with company as (insert into public.companies (name) values ('Perusahaan Tes') returning id),
    brand as (
      update public.brands set company_id = company.id from company where brands.subdomain = '${subdomain}'
    )
    update public.staff set company_id = company.id from company where staff.username = '${username}'
  `)
}

test('the developer picks one folder and every old photo finds its work order', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== 'laptop', 'a phone has no folder to pick')
  const subdomain = addBrand()
  addCut(subdomain)
  const names = addOldOrders(subdomain)
  const folder = testInfo.outputPath('foto-wo')
  mkdirSync(folder)
  writeFileSync(`${folder}/notes.txt`, 'something else')
  for (const name of names) {
    const place = `${folder}/${randomUUID()}`
    mkdirSync(place)
    writeFileSync(`${place}/${name}.jpg`, picture)
  }

  const username = newUsername()
  await signUp(page, username)
  moveToOwnCompany(subdomain, username)
  approve(username, 'developer')
  await page.getByRole('button', { name: 'Cek lagi' }).click()
  await expectHeading(page, 'Halo')
  await page.goto('/settings/doubleco')
  await expect(page.getByText(/2 WO lama belum ada fotonya/)).toBeVisible()
  await page
    .getByLabel('Pilih folder foto')
    .and(page.locator('input'))
    .setInputFiles(folder)
  await expect(page.getByText('2 foto cocok dengan WO-nya.')).toBeVisible()
  await expectToFit(page, testInfo, 'old-photos')
  await page.getByRole('button', { name: 'Masukkan 2 foto' }).click()
  await expect(page.getByText('2 foto sudah masuk ke WO dan produknya.')).toBeVisible()

  await page.goto('/cutting/orders')
  await page.getByRole('link', { name: /W-003-WLF/ }).click()
  await expect(page.getByRole('img', { name: 'Foto sampel' })).toBeVisible()
})
