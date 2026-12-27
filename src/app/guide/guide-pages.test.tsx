import { screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import type { StaffBrand } from '@/shared/current-staff'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'
import { namesIn } from '../../../tests/names-in'

function openAs(path: string, changes: Partial<StaffBrand>) {
  const server = fakeSupabase({ brands: [sampleBrand(changes)] })
  server.keepSignedIn()
  return openApp(path)
}

const cashier: Partial<StaffBrand> = { roles: ['cashier'] }
const owner: Partial<StaffBrand> = { is_owner: true, roles: [] }

it('lists the daily tasks of a role first, then every task they may do', async () => {
  openAs('/guide', cashier)
  expect(await namesIn('list', 'Tiap hari')).toEqual([
    'Jual barang di kasir',
    'Jual satuan, ganti harga, dan diskon',
    'Terima kiriman di toko',
    'Pembeli mengembalikan barang',
    'Tutup kas di akhir hari',
  ])
  expect(await namesIn('list', 'Kasir')).toContain(
    'Cari struk, cetak lagi, atau batalkan',
  )
  expect(screen.queryByRole('list', { name: 'Upah dan gaji' })).toBeNull()
  expect(screen.queryByLabelText('Panduan untuk')).toBeNull()
})

it('answers a question in the search, and opens the page it belongs to', async () => {
  const user = openAs('/guide', cashier)
  await user.type(await screen.findByLabelText('Cari di panduan, misal salah'), 'tukar')
  expect(await screen.findByText('Mau tukar barang?')).toBeVisible()
  await user.click(
    screen.getByRole('link', { name: 'Panduan: Pembeli mengembalikan barang' }),
  )
  expect(
    await screen.findByRole('heading', { name: 'Pembeli mengembalikan barang' }),
  ).toBeVisible()
})

it('says so when the guide has no answer', async () => {
  openAs('/guide?q=zzzz', cashier)
  expect(await screen.findByText('Belum ada di panduan')).toBeVisible()
})

it('keeps all questions together, closed until pressed', async () => {
  const user = openAs('/guide', cashier)
  await user.click(await screen.findByRole('tab', { name: 'Tanya jawab' }))
  const kasir = within(await screen.findByRole('region', { name: 'Kasir' }))
  const answer = kasir.getByText('Isi 0.')
  expect(answer).not.toBeVisible()
  await user.click(kasir.getByText('Lacinya kosong?'))
  expect(answer).toBeVisible()
})

it('shows one task with its steps, picture, answers, and the page itself', async () => {
  openAs('/guide/closeDrawer', cashier)
  const steps = within(await screen.findByRole('list', { name: 'Langkahnya' }))
  expect(steps.getAllByRole('listitem')).toHaveLength(4)
  expect(screen.getByRole('img', { name: /^Contoh layar/ })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Buka halamannya' })).toHaveAttribute(
    'href',
    '/cash-closings/new',
  )
  expect(await namesIn('list', 'Kasir, panduan lain')).toHaveLength(4)
})

it('hides a task of another role', async () => {
  openAs('/guide/payWages', cashier)
  expect(await screen.findByRole('heading', { name: 'Halaman tidak ada' })).toBeVisible()
})

it('lets the owner read and print the guide of another role', async () => {
  vi.stubGlobal('print', vi.fn())
  const user = openAs('/guide', owner)
  await user.selectOptions(await screen.findByLabelText('Panduan untuk'), 'Finishing')
  await waitFor(async () =>
    expect(await namesIn('list', 'Tiap hari')).toContain('Catat pekerjaan finishing'),
  )
  await user.click(screen.getByRole('link', { name: 'Cetak panduan' }))
  const sheets = await screen.findAllByRole('article', { name: /^Panduan Finishing/ })
  expect(sheets.length).toBeGreaterThan(1)
  expect(screen.getByLabelText('Panduan untuk')).toHaveValue('finishing')
  await user.selectOptions(screen.getByLabelText('Panduan untuk'), 'Kasir')
  expect(
    await screen.findAllByRole('article', { name: /^Panduan Kasir/ }),
  ).not.toHaveLength(0)
})

it('prints a table of contents first, with the page of every task', async () => {
  openAs('/print/guide', cashier)
  const first = await screen.findByRole('article', {
    name: /^Panduan Kasir, Halaman 1 dari/,
  })
  const contents = within(first)
  expect(contents.getByRole('heading', { name: 'Daftar isi' })).toBeVisible()
  expect(
    contents.getAllByRole('list').map((list) => list.getAttribute('aria-label')),
  ).toEqual([
    'Tiap hari',
    'Kasir',
    'Kirim dan pesanan',
    'Produk dan stok',
    'Pengaturan',
    'Untuk semua orang',
  ])
  const sell = within(contents.getByRole('list', { name: 'Kasir' })).getByRole('link', {
    name: /^Jual barang di kasir/,
  })
  expect(sell).toHaveTextContent(/2$/)
  expect(sell).toHaveAttribute('href', '/print/guide#guide-sell')
  const second = within(screen.getByRole('article', { name: /, Halaman 2 dari/ }))
  expect(second.getByRole('heading', { name: 'Jual barang di kasir' })).toBeVisible()
})

it('prints one task alone', async () => {
  const user = openAs('/guide/sell', cashier)
  await user.click(await screen.findByRole('link', { name: 'Cetak' }))
  expect(
    await screen.findByRole('article', { name: 'Panduan, Halaman 1 dari 1' }),
  ).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Jual barang di kasir' }))
  expect(await screen.findByRole('list', { name: 'Langkahnya' })).toBeVisible()
})

it('starts someone new with the daily tasks on the home page', async () => {
  const user = openAs('/', cashier)
  const card = within(
    await screen.findByRole('complementary', {
      name: 'Baru pertama kali? Mulai dari sini.',
    }),
  )
  await user.click(await card.findByRole('link', { name: 'Tutup kas di akhir hari' }))
  expect(await screen.findByRole('list', { name: 'Langkahnya' })).toBeVisible()
})

it('is reached from the account, and found from the search of the app', async () => {
  const user = openAs('/account', cashier)
  await user.click(await screen.findByRole('link', { name: 'Panduan' }))
  expect(await screen.findByRole('heading', { name: 'Panduan' })).toBeVisible()
  await user.click(screen.getAllByRole('link', { name: 'Cari' })[0] as HTMLElement)
  await user.type(await screen.findByLabelText('Cari apa saja'), 'retur')
  expect(await namesIn('list', 'Panduan')).toContain('Pembeli mengembalikan barang')
})
