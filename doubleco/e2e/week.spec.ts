import { randomUUID } from 'node:crypto'
import { expect, type Page, test } from '@playwright/test'
import { readLocalSupabase } from '../../tests/local-supabase'
import { runSql } from '../../tests/run-sql'
import { addBrand, addMaterials, addSewer } from '../../tests/sample-brand'
import { today, weekday } from '../src/server/days'

const password = 'a-long-enough-password'

async function addHeadOfProduction(subdomain: string) {
  const username = `d${randomUUID().replaceAll('-', '').slice(0, 12)}`
  const local = readLocalSupabase()
  runSql('delete from private.sign_up_attempts')
  await fetch(`${local.API_URL}/functions/v1/sign-up`, {
    method: 'POST',
    headers: { apikey: local.PUBLISHABLE_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ username, password, brand_subdomain: 'contoh-satu' }),
  })
  runSql(`
    update public.staff set status = 'active' where username = '${username}';
    insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
    select staff.company_id, staff.id, brands.id, 'admin' from public.staff, public.brands
    where staff.username = '${username}' and brands.subdomain = '${subdomain}'
  `)
  return username
}

async function openCard(page: Page, number: string, mode: string) {
  await page.goto('/scan')
  await page.getByRole('tab', { name: mode }).click()
  await page.getByLabel('Nomor kartu').fill(number)
  await page.getByRole('button', { name: 'Buka' }).click()
}

const press = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).click()

test('the head of production runs a week on the screens of Doubleco', async ({
  page,
}) => {
  const subdomain = addBrand()
  addMaterials(subdomain)
  addSewer(subdomain)
  const username = await addHeadOfProduction(subdomain)

  await page.goto('/')
  await expect(page.getByRole('note')).toContainText('UJI COBA')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await press(page, 'Masuk')
  await expect(page.getByRole('heading', { name: 'Scan kartu jahit' })).toBeVisible()

  await page.goto('/work-order/baru')
  await page.getByLabel('Tukang potong').fill('WAWAN')
  await page.getByLabel('Bahan', { exact: true }).fill('BLACK SWAN')
  await page.getByLabel('Kode bahan').fill('BLS')
  await press(page, 'M')
  await page.getByPlaceholder('Ukuran lain, mis. JUMBO').fill('MIDI')
  await page.keyboard.press('Enter')
  await press(page, 'Buat WO')
  await expect(page.getByRole('heading', { name: 'W-001-BLS' })).toBeVisible()

  await page.getByLabel('Isi iketan MIDI').fill('12 10')
  await press(page, 'Simpan & cetak 2 kartu')
  const sheets = page.locator('[data-print-sheet]')
  await expect(sheets).toHaveCount(2)
  await expect(sheets.first()).toContainText('UJI COBA')
  const number = (await sheets.first().innerText()).match(/KJ-\d{4}-\d{4}/)?.[0] ?? ''

  await openCard(page, number, 'Setor')
  await page.getByLabel('Penjahit / CMT yang setor').fill('29')
  await press(page, 'Catat setor')
  if (weekday(today()) === 0) await press(page, 'Tetap simpan')
  await expect(page.getByText('1 kartu', { exact: true })).toBeVisible()

  await openCard(page, number, 'Periksa')
  await press(page, 'Catat pemeriksaan')
  await expect(page.getByText('Semua kartu yang disetor sudah diperiksa.')).toBeVisible()

  await page.goto('/gajian')
  await expect(page.getByText('Dodi Contoh')).toBeVisible()
  await press(page, 'Kunci gajian')
  await page.getByRole('dialog').getByRole('button', { name: /Kunci/ }).click()
  await press(page, 'Tetap simpan')
  await press(page, 'Tandai dibayar')
  await expect(page.getByText('1/1 dibayar')).toBeVisible()
  await expect(page.getByText('Rp 24.000').first()).toBeVisible()
})
