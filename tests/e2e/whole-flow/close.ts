import { expect, type Page } from '@playwright/test'
import { type Crew, save } from './people'

async function payWages(owner: Page, sewing: Page) {
  await sewing.goto('/cash-advances/new')
  await sewing.getByRole('button', { name: 'Pekerja' }).click()
  await sewing.getByRole('button', { name: '29 · Yati Contoh' }).click()
  await sewing.getByLabel('Jumlah').fill('50000')
  await save(sewing)
  await expect(sewing.getByRole('table', { name: 'Kasbon' })).toContainText('50.000')

  await owner.goto('/deductions')
  await owner.getByRole('button', { name: 'Potong upah' }).first().click()
  await expect(owner.getByText('Dipotong').first()).toBeVisible()

  await sewing.goto('/payroll')
  await expect(sewing.getByText('Total untuk 3 pekerja')).toBeVisible()
  await sewing.getByRole('button', { name: 'Potong kasbon 1 pekerja' }).click()
  const repayments = sewing.getByRole('dialog', { name: 'Potong kasbon' })
  await repayments.getByLabel('29 · Yati Contoh').fill('50000')
  await repayments.getByRole('button', { name: 'Simpan' }).click()
  await expect(sewing.getByText('Potongan kasbon disimpan')).toBeVisible()
  await owner.goto('/payroll')
  await owner.getByRole('button', { name: 'Kunci upah minggu ini' }).click()
  const lock = owner.getByRole('dialog')
  await lock.getByRole('button', { name: 'Kunci upah minggu ini' }).click()
  await owner.getByRole('link', { name: /29 · Yati Contoh/ }).click()
  await owner.getByRole('button', { name: 'Tandai sudah dibayar' }).click()
  const paying = owner.getByRole('dialog')
  await paying.getByLabel('Dibayar dari').selectOption('Rekening contoh')
  await paying.getByRole('button', { name: 'Sudah dibayar' }).click()
  await expect(owner.getByText(/^Dibayar .* dari Rekening contoh/)).toBeVisible()
}

async function payTheSupplier(finance: Page) {
  await finance.goto('/finance/debts')
  const debts = finance.getByRole('table', { name: 'Tempo supplier' })
  await debts.getByRole('link', { name: 'Bayar', exact: true }).click()
  await expect(finance.getByLabel('Jumlah dibayar')).toHaveValue('Rp 2.000.000')
  await finance.getByLabel('Dibayar dari').selectOption('Rekening contoh')
  await save(finance)
  await expect(finance).toHaveURL(/debts$/)
  await finance.goto('/finance/entries/new')
  await finance.getByLabel('Jumlah').fill('300000')
  await finance.getByLabel('Untuk apa').selectOption('Listrik dan air')
  await finance.getByLabel('Dibayar dari').selectOption('Rekening contoh')
  await save(finance)
  await expect(finance.getByText('Rp 49.015.000')).toBeVisible()
}

async function readReports(owner: Page) {
  const numbers = {
    '/': ['Rp 1.500.000', 'Rp 433.494', 'Rp 49.015.000'],
    '/reports/sales': ['1.500.000'],
    '/reports/profit': ['Rp 766.506', 'Rp 733.494', '433.494'],
    '/reports/stock': ['2.020.000', '700.000'],
    '/reports/materials': ['1.600.000'],
    '/reports/rejects': ['57.488'],
    '/products/costs': ['60.962'],
  }
  for (const [path, amounts] of Object.entries(numbers)) {
    await owner.goto(path)
    for (const amount of amounts) {
      await expect(owner.getByRole('main').getByText(amount).first()).toBeVisible()
    }
  }
}

async function typeOverRecords(owner: Page) {
  await owner.goto('/products/costs')
  await owner.getByRole('table', { name: 'HPP' }).getByRole('link').first().click()
  await owner.getByRole('link', { name: 'Isi HPP' }).click()
  await expect(owner.getByRole('region', { name: 'Kain' })).toContainText('Dari catatan')
  await owner.getByLabel(/^HPP per baju/).fill('100000')
  await expect(owner.getByText(/^Tidak dipakai, karena semua bagian/)).toBeVisible()
  await save(owner)
  await expect(owner.getByText('Rp 60.962').first()).toBeVisible()
}

export async function close(crew: Crew) {
  await payWages(crew.owner, crew.sewing)
  await payTheSupplier(crew.finance)
  await readReports(crew.owner)
  await typeOverRecords(crew.owner)
  await readReports(crew.owner)
}
