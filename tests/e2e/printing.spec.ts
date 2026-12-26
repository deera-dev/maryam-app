import { expect, type Page, test } from '@playwright/test'
import { expectToFit } from './accounts-helpers'
import {
  addBrand,
  addCut,
  addStore,
  signInAsAdmin,
  signInAsCashier,
} from './brand-helpers'

type Sent = { call?: string; uid?: string; params?: PrintJob }
type PrintJob = {
  printer: { name: string }
  options: { size: object }
  data: { data: string }[]
}

async function fakeQzTray(page: Page) {
  const jobs: PrintJob[] = []
  const answers: Record<string, unknown> = {
    getVersion: '2.2.5',
    'printers.find': ['Printer contoh'],
  }
  await page.routeWebSocket(/^wss:\/\/localhost:/, (socket) => {
    socket.onMessage((message) => {
      if (!String(message).startsWith('{')) return
      const { call = '', uid, params } = JSON.parse(String(message)) as Sent
      if (call === 'print' && params) jobs.push(params)
      if (uid) socket.send(JSON.stringify({ uid, result: answers[call] ?? null }))
    })
  })
  return jobs
}

test('an admin shifts the prints and prints without a dialog', async ({
  page,
}, testInfo) => {
  const jobs = await fakeQzTray(page)
  const subdomain = addBrand()
  addCut(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/settings/printing')
  await expect(
    page.getByRole('button', { name: 'Cari printer', exact: true }),
  ).toBeVisible()
  await expectToFit(page, testInfo, 'printing')
  await page.getByRole('link', { name: 'Atur geseran' }).click()
  await expect(page.getByText('Belum digeser')).toBeVisible()
  await expectToFit(page, testInfo, 'print-shift')
  await page.getByRole('button', { name: 'Turun' }).click()
  await page.getByRole('button', { name: 'Simpan geseran' }).click()
  await expect(page.getByText('Geseran disimpan')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Digeser 0,5 mm ke bawah')).toBeVisible()

  await page.emulateMedia({ media: 'print' })
  await expect(page.getByRole('button', { name: 'Turun' })).toBeHidden()
  await expect(page.getByRole('article', { name: 'Halaman uji' })).toBeVisible()
  await page.emulateMedia({ media: 'screen' })

  await page.getByRole('link', { name: 'Printer' }).click()
  await page.getByRole('button', { name: 'Cari printer', exact: true }).click()
  await page.getByLabel('Kartu jahit, 6 × 10 cm').selectOption('Printer contoh')
  await page.getByLabel('Label, 40 × 30 mm').selectOption('Printer contoh')
  await expectToFit(page, testInfo, 'printing-printers')
  await page.getByRole('link', { name: 'Atur geseran' }).click()
  await page.getByRole('button', { name: 'Cetak halaman uji' }).click()
  await expect(page.getByText('Dikirim ke Printer contoh')).toBeVisible()
  const pdf = Buffer.from(jobs[0]?.data[0]?.data ?? '', 'base64')
  await testInfo.attach('test-page.pdf', { body: pdf, contentType: 'application/pdf' })
  expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
  expect(pdf.toString('latin1')).toMatch(/MediaBox \[0 0 170\.\d+ 283\.\d+\]/)
  expect(pdf.length).toBeGreaterThan(5_000)

  await page.goto('/sewing')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await page.getByRole('button', { name: 'Cetak label' }).click()
  await expect(page.getByRole('img', { name: 'Label W-001-WLF' })).toBeVisible()
  await expectToFit(page, testInfo, 'print-label')
  await page.getByLabel('Jumlah label').fill('3')
  await page.getByRole('button', { name: 'Cetak 3 label' }).click()
  await expect(page.getByText('3 label dikirim ke printer')).toBeVisible()
  const label = Buffer.from(jobs[1]?.data[0]?.data ?? '', 'base64')
  expect(label.toString('latin1')).toMatch(/^SIZE 40 mm,30 mm[\s\S]*PRINT 1,3\r\n$/)
  expect(label.filter((byte) => byte !== 255).length).toBeGreaterThan(500)
})

test('a cashier picks the receipt printer of the laptop once', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name.startsWith('phone'), 'QZ Tray only runs on a computer')
  const jobs = await fakeQzTray(page)
  const subdomain = addBrand()
  addStore(subdomain)
  await signInAsCashier(page, subdomain)
  await page.goto('/settings/printing')
  await page.getByRole('button', { name: 'Cari printer di komputer ini' }).click()
  await page
    .getByRole('combobox', { name: 'Printer struk' })
    .selectOption('Printer contoh')
  await expectToFit(page, testInfo, 'receipt-computer')
  await page.reload()
  await page.getByRole('button', { name: 'Cetak contoh struk' }).click()
  await expect(page.getByText('Struk dikirim ke printer')).toBeVisible()
  const receipt = Buffer.from(jobs[0]?.data[0]?.data ?? '', 'base64')
  expect(receipt.toString('latin1')).toMatch(/CONTOH[\s\S]*Total +Rp 400\.000/)

  await page.getByText('Cara 2', { exact: true }).click()
  await page.getByRole('button', { name: 'Cetak contoh struk' }).click()
  await expect.poll(() => jobs.length).toBe(2)
  const drawn = Buffer.from(jobs[1]?.data[0]?.data ?? '', 'base64')
  expect(drawn.toString('latin1')).toMatch(/^SIZE 78 mm,\d+ mm[\s\S]*PRINT 1,1\r\n$/)
  expect(drawn.length).toBeGreaterThan(5_000)
})
