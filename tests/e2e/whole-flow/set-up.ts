import { expect, type Page } from '@playwright/test'
import { save } from './people'

async function addPlaces(owner: Page) {
  for (const [name, kind] of [
    ['Gudang kain', 'Gudang bahan'],
    ['Gudang jadi', 'Gudang barang jadi'],
    ['Toko 1', 'Toko'],
  ] as const) {
    await owner.goto('/settings/locations/new')
    await owner.getByLabel('Nama lokasi').fill(name)
    await owner.getByLabel('Jenis').selectOption(kind)
    await save(owner)
    await expect(owner.getByRole('link', { name: new RegExp(name) })).toBeVisible()
  }
}

async function addAccounts(owner: Page) {
  await owner.goto('/settings/cash-accounts/new')
  await owner.getByLabel('Nama akun', { exact: true }).fill('Rekening contoh')
  await owner.getByLabel('Jenis').selectOption('Rekening bank')
  await save(owner)
  await expect(owner.getByRole('link', { name: /Rekening contoh/ })).toBeVisible()
  await owner.goto('/settings/cash-accounts/new')
  await owner.getByLabel('Nama akun', { exact: true }).fill('Laci contoh')
  await owner.getByLabel('Jenis').selectOption('Laci kasir')
  await owner.getByLabel('Toko').selectOption('Toko 1')
  await save(owner)
  await expect(owner.getByRole('link', { name: /Laci contoh/ })).toBeVisible()
  await owner.goto('/finance')
  await owner.getByRole('link', { name: 'Isi saldo awal' }).click()
  await owner.getByLabel('Rekening contoh').fill('50000000')
  await owner.getByLabel('Laci contoh').fill('500000')
  await save(owner)
  await expect(owner.getByText('Rp 50.500.000')).toBeVisible()
}

async function addNames(owner: Page) {
  for (const [list, field, name] of [
    ['colors', 'Nama warna', 'Hitam'],
    ['colors', 'Nama warna', 'Putih'],
  ] as const) {
    await owner.goto(`/settings/names/${list}/new`)
    await owner.getByLabel(field).fill(name)
    await save(owner)
    await expect(owner.getByRole('link', { name: new RegExp(name) })).toBeVisible()
  }
  for (const size of ['Midi', 'Jumbo']) {
    await owner.goto('/settings/sizes/new')
    await owner.getByLabel('Nama ukuran').fill(size)
    await save(owner)
    await expect(owner.getByRole('link', { name: new RegExp(size) })).toBeVisible()
  }
  await owner.goto('/settings/reject-reasons/new')
  await owner.getByLabel('Alasan').fill('Jahitan miring')
  await save(owner)
  await expect(owner.getByRole('link', { name: /Jahitan miring/ })).toBeVisible()
  await owner.goto('/settings/cutters/new')
  await owner.getByLabel('Nama tukang potong', { exact: true }).fill('Wawan')
  await owner.getByLabel('Inisial').focus()
  await save(owner)
  await expect(owner.getByRole('link', { name: /Wawan/ })).toBeVisible()
}

async function addRates(owner: Page) {
  await owner.goto('/settings/wage-rates')
  await owner.getByRole('tab', { name: 'Ubah' }).click()
  await owner.getByLabel('S (mudah)').fill('10000')
  await owner.getByLabel('M (sedang)').fill('15000')
  await owner.getByLabel('L (susah)').fill('20000')
  await save(owner)
  await expect(owner.getByText('Tersimpan')).toBeVisible()
  await owner.goto('/settings/cutting-rates')
  await owner.getByRole('tab', { name: 'Ubah' }).click()
  await owner.getByLabel('2x gelaran').fill('1000')
  await save(owner)
  await expect(owner.getByText('Tersimpan')).toBeVisible()
  await owner.goto('/settings/finishing-tasks/new')
  await owner.getByLabel('Pekerjaan', { exact: true }).fill('Setrika')
  await save(owner)
  await expect(owner.getByRole('link', { name: /Setrika/ })).toBeVisible()
  await owner.goto('/settings/finishing-rates')
  await owner.getByRole('tab', { name: 'Ubah umum' }).click()
  await owner.getByLabel('Setrika').fill('500')
  await save(owner)
  await expect(owner.getByText('Tersimpan')).toBeVisible()
  await owner.goto('/settings/fixed-costs')
  await owner.getByLabel('Nama biaya, baris 1').fill('Listrik')
  await owner.getByLabel('Per pcs, baris 1').fill('2000')
  await save(owner)
  await expect(owner.getByText('Tersimpan')).toBeVisible()
}

export async function hireWorkers(sewing: Page) {
  await sewing.goto('/workers/fill')
  for (const [place, code, name, kind] of [
    ['1', '29', 'Yati Contoh', 'Jahit'],
    ['2', '30', 'Rina Contoh', 'Finishing'],
  ] as const) {
    await sewing.getByLabel(`Kode, baris ${place}`).fill(code)
    await sewing.getByLabel(`Nama pekerja, baris ${place}`).fill(name)
    await sewing.getByLabel(`Pekerjaan, baris ${place}`).fill(kind)
    await sewing.getByLabel(`Nama bank atau dompet, baris ${place}`).fill('DANA')
    await sewing.getByLabel(`Nomor rekening, baris ${place}`).fill('0812000000')
  }
  await save(sewing)
  await expect(sewing.getByRole('link', { name: /Yati Contoh/ })).toBeVisible()
}

export async function setUp(owner: Page) {
  await addPlaces(owner)
  await addAccounts(owner)
  await addNames(owner)
  await addRates(owner)
}
