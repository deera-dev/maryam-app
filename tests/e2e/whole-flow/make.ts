import { expect, type Page } from '@playwright/test'
import { type Crew, save } from './people'

const inAMonth = () => new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)

async function receiveCloth(page: Page) {
  await page.goto('/suppliers/new')
  await page.getByLabel('Nama supplier', { exact: true }).fill('Toko Kain')
  await save(page)
  await expect(page.getByRole('link', { name: /Toko Kain/ })).toBeVisible()
  await page.goto('/fabrics/new')
  await page.getByLabel('Nama bahan', { exact: true }).fill('Wolfis')
  await page.getByLabel('Singkatan').focus()
  await page.getByLabel('Supplier', { exact: true }).selectOption('Toko Kain')
  await page.getByLabel('Kode dari supplier').fill('MJF 256')
  await page.getByLabel('Jenis bahan', { exact: true }).selectOption('Polos')
  await page.getByLabel('Nomor').fill('1')
  await page.getByLabel('Warna', { exact: true }).selectOption('Hitam')
  await page.getByRole('button', { name: 'Tambah warna' }).click()
  await page.getByLabel('Nomor').nth(1).fill('2')
  await page.getByLabel('Warna', { exact: true }).nth(1).selectOption('Putih')
  await save(page)
  await expect(page.getByRole('link', { name: /Wolfis/ })).toBeVisible()

  await page.goto('/fabrics/receive')
  await page.getByLabel('Bahan, baris 1').fill('wolf')
  await page.getByRole('listbox', { name: 'Bahan' }).getByRole('option').click()
  await expect(page.getByLabel('Jumlah, baris 1')).toBeFocused()
  for (const row of [1, 2]) {
    await page.getByLabel(`Jumlah, baris ${row}`).fill('50')
    await page.getByLabel(`Harga per yard, baris ${row}`).fill('20000')
  }
  await page.getByText('Tempo', { exact: true }).click()
  await page.getByLabel('Jatuh tempo').fill(inAMonth())
  await expect(page.getByText('Rp 2.000.000')).toBeVisible()
  await save(page)
  await expect(page.getByRole('heading', { name: /^BL-/ })).toBeVisible()
}

async function buyThread(page: Page) {
  await page.goto('/supplies/new')
  await page.getByLabel('Nama alat', { exact: true }).fill('Benang putih')
  await page.getByLabel('Jenis alat', { exact: true }).selectOption('Benang')
  await page.getByLabel('Batas minimum').fill('60')
  await save(page)
  await expect(page.getByRole('link', { name: /Benang putih/ })).toBeVisible()
  await page.goto('/supplies/buy')
  await page.getByLabel('Alat, baris 1').fill('benang')
  await page.getByRole('listbox', { name: 'Alat' }).getByRole('option').click()
  await expect(page.getByLabel('Jumlah, baris 1')).toBeFocused()
  await page.getByLabel('Jumlah, baris 1').fill('100')
  await page.getByLabel('Total harga, baris 1').fill('100000')
  await page.getByLabel('Supplier', { exact: true }).selectOption('Toko Kain')
  await page.getByLabel('Dibayar dari').selectOption('Rekening contoh')
  await save(page)
  await expect(page.getByText(/Rp 1.000 per roll/)).toBeVisible()
}

async function cut(page: Page) {
  await page.goto('/cutting/orders/new')
  await page.getByLabel('Tukang potong').selectOption('Wawan')
  await page.getByRole('button', { name: 'Bahan utama' }).click()
  await page
    .getByRole('dialog', { name: 'Pilih bahan' })
    .getByRole('button', { name: /Wolfis/ })
    .click()
  await page.getByText('Midi', { exact: true }).click()
  await page.getByText('Jumbo', { exact: true }).click()
  await save(page)
  await expect(page.getByRole('article', { name: 'W-001-WLF' })).toBeVisible()
  await page.goto('/cutting/orders')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await page.getByRole('link', { name: 'Isi hasil potong' }).click()
  await page.getByRole('textbox', { name: '1 · Hitam' }).fill('40')
  await page.getByRole('textbox', { name: '2 · Putih' }).fill('40')
  for (const color of ['1 · Hitam', '2 · Putih']) {
    const group = page.getByRole('group', { name: color })
    await group.getByLabel('Midi').fill('12')
    await group.getByLabel('Jumbo').fill('8')
  }
  await page.getByLabel('Jumlah gelaran').fill('2')
  await expect(page.getByText('40 pcs', { exact: true })).toBeVisible()
  await save(page)
  await expect(page.getByRole('heading', { name: 'W-001-WLF' })).toBeVisible()
}

async function countThread(page: Page) {
  await page.goto('/supplies/use')
  await page.getByLabel('Kode model, baris 1').fill('w001')
  await page.getByRole('option', { name: /W-001-WLF/ }).click()
  await expect(page.getByLabel('Alat, baris 1')).toBeFocused()
  await page.getByLabel('Alat, baris 1').fill('benang')
  await page.getByRole('option', { name: /Benang putih/ }).click()
  await expect(page.getByLabel('Per baju, baris 1')).toBeFocused()
  await page.getByLabel('Per baju, baris 1').fill('1')
  await save(page)
  await expect(page.getByLabel('Per baju, baris 1')).toBeHidden()
}

async function sew(page: Page) {
  await page.goto('/sewing/cards/new')
  await page.getByLabel('Tingkat upah semua').selectOption('M (sedang)')
  await page.getByLabel('Isi satu ikat', { exact: true }).fill('40')
  await expect(page.getByText('2 kartu', { exact: true })).toBeVisible()
  await save(page)
  await expect(page.getByRole('article').first()).toBeVisible()

  await page.goto('/sewing/scan')
  await page.getByRole('button', { name: 'Penjahit yang setor' }).click()
  await page.getByRole('button', { name: '29 · Yati Contoh' }).click()
  const number = page.getByLabel('Nomor kartu', { exact: true })
  for (const place of ['0001', '0002']) {
    await number.fill(place)
    await number.press('Enter')
  }
  const cards = page.getByRole('list', { name: 'Kartu yang disetor' })
  await expect(cards.getByRole('listitem')).toHaveCount(2)
  await page.getByRole('button', { name: /^Bagus, KJ-.*0001/ }).click()
  await cards.getByLabel('Penyebab').selectOption('Jahitan miring')
  await cards.getByLabel('Tindakan').selectOption('Rusak permanen')
  await save(page)
  await expect(page.getByText(/2 kartu · 40 pcs, 1 cacat/)).toBeVisible()
}

async function finish(page: Page) {
  await page.goto('/finishing')
  await page.getByRole('link', { name: /W-001-WLF/ }).click()
  await page.getByRole('link', { name: 'Catat pekerjaan' }).last().click()
  await page.getByLabel('Pekerja', { exact: true }).selectOption('30 · Rina Contoh')
  await save(page)
  await expect(page.getByText('39 dari 39', { exact: true })).toBeVisible()
  await page.goto('/finishing/batches/new')
  await page.getByLabel('Tempat tujuan').selectOption('Gudang jadi')
  await page.getByRole('button', { name: 'Kode model' }).click()
  const picker = page.getByRole('dialog', { name: 'Pilih kode model' })
  await picker.getByRole('button', { name: /39 pcs di finishing/ }).click()
  await picker.getByRole('button', { name: 'Selesai, 1 dipilih' }).click()
  await page.getByRole('button', { name: 'Isi semua yang ada' }).click()
  await save(page)
  await expect(page.getByText('Ke Gudang jadi')).toBeVisible()
}

export async function make(crew: Crew) {
  await receiveCloth(crew.fabrics)
  await buyThread(crew.admin)
  await cut(crew.cutting)
  await countThread(crew.admin)
  await sew(crew.sewing)
  await finish(crew.finishing)
}
