import { expect, type Page, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { addCards } from '../sample-cards'
import { expectToFit } from './accounts-helpers'
import { addBrand, signInAsAdmin } from './brand-helpers'

async function typeNumbers(page: Page, places: string[]) {
  const number = page.getByLabel('Nomor kartu', { exact: true })
  for (const place of places) {
    await number.fill(place)
    await number.press('Enter')
  }
}

const places = (from: number, amount: number) =>
  Array.from({ length: amount }, (_, index) => String(from + index).padStart(4, '0'))

async function openPage(page: Page, cards: number) {
  const subdomain = addBrand()
  addCards(subdomain, cards)
  await signInAsAdmin(page, subdomain)
  await page.goto('/sewing/scan')
  await page.getByRole('button', { name: 'Penjahit yang setor' }).click()
  await page.getByRole('button', { name: '29 · Dodi Contoh' }).click()
  return subdomain
}

test('twenty cards come back and are inspected in one save', async ({
  page,
}, testInfo) => {
  const subdomain = await openPage(page, 25)
  await typeNumbers(page, places(1, 20))
  const list = page.getByRole('list', { name: 'Kartu yang disetor' })
  await expect(list.getByRole('listitem')).toHaveCount(20)
  await expect(page.getByText('20 kartu', { exact: true })).toBeVisible()
  await expectToFit(page, testInfo, 'hand-ins')

  await page.getByRole('button', { name: 'Bagus, KJ-2612-0019' }).click()
  const card = list.getByRole('listitem', { name: 'KJ-2612-0019' })
  await expect(card.getByLabel('Penyebab')).toBeVisible()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(card.getByRole('alert')).toContainText('KJ-2612-0019: Isi penyebab')
  await card.getByLabel('Penyebab').selectOption('Jahitan miring')
  await card.getByLabel('Tindakan').selectOption('Rusak permanen')
  await expectToFit(page, testInfo, 'hand-ins-fault')
  await page.getByRole('button', { name: 'Simpan' }).click()

  await expect(
    page.getByText('20 kartu · 240 pcs, 1 cacat · 29 · Dodi Contoh'),
  ).toBeVisible()
  await expect(page.getByText(/Belum ada kartu di daftar/)).toBeVisible()
  const today = page.getByRole('table', { name: 'Setoran hari ini' })
  await expect(today.locator('tbody tr')).toHaveCount(20)
  expect(
    runSql(`
      select count(distinct cards.id) || ' ' || sum(lines.quantity) || ' ' || count(distinct proposals.id)
      from public.sewing_cards as cards
      join public.brands on brands.id = cards.brand_id and brands.subdomain = '${subdomain}'
      join public.inspections on inspections.sewing_card_id = cards.id
      join public.inspection_items as lines on lines.inspection_id = inspections.id
      left join public.deduction_proposals as proposals on proposals.inspection_id = inspections.id
      where cards.handed_in_on is not null and cards.worker_id is not null
    `),
  ).toBe('20 240 1')
})

test('a refused card is named, and the list is still there after leaving', async ({
  page,
}, testInfo) => {
  const subdomain = await openPage(page, 12)
  await typeNumbers(page, ['1'])
  const found = page.getByRole('list', { name: 'Yang mana?' })
  await expect(found.getByRole('listitem')).toHaveCount(2)
  await expectToFit(page, testInfo, 'hand-ins-choose')
  await found.getByRole('button', { name: /KJ-2612-0011/ }).click()
  await typeNumbers(page, ['12'])
  const list = page.getByRole('list', { name: 'Kartu yang disetor' })
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await typeNumbers(page, ['12'])
  await expect(page.getByText('Kartu KJ-2612-0012 sudah ada di daftar.')).toBeVisible()
  runSql(`
    update public.sewing_cards as cards set voided_at = now(), void_reason = 'Tes' from public.brands
    where brands.id = cards.brand_id and brands.subdomain = '${subdomain}' and cards.number = 'KJ-2612-0012'
  `)
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(
    list
      .getByRole('alert')
      .filter({ hasText: 'KJ-2612-0012: Kartu ini sudah dibatalkan.' }),
  ).toBeVisible()
  await expectToFit(page, testInfo, 'hand-ins-refused')
  await page.goto('/')
  await page.goto('/sewing/scan')
  await expect(list.getByRole('listitem')).toHaveCount(2)
  await expectToFit(page, testInfo, 'hand-ins-draft')
  await page.getByRole('button', { name: 'Keluarkan KJ-2612-0012' }).click()
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('1 kartu · 12 pcs · 29 · Dodi Contoh')).toBeVisible()
})

test('a hundred waiting cards are inspected at once', async ({ page }, testInfo) => {
  test.slow()
  await openPage(page, 100)
  await page.getByText('Setor saja').click()
  await typeNumbers(page, places(1, 100))
  const list = page.getByRole('list', { name: 'Kartu yang disetor' })
  await expect(list.getByRole('listitem')).toHaveCount(100)
  await expectToFit(page, testInfo, 'hand-ins-hundred')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText(/^100 kartu · 1.200 pcs/)).toBeVisible()
  await page.getByRole('button', { name: 'Periksa semua, 30 kartu' }).click()
  await expect(list.getByRole('listitem')).toHaveCount(30)
  await expect(page.getByRole('radio', { name: 'Setor + periksa' })).toBeChecked()
  await expectToFit(page, testInfo, 'hand-ins-queue')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText(/^30 kartu · 360 pcs/)).toBeVisible()
})
