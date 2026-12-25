import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { fakeStaffScreen } from '../../../tests/fake-staff'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'

async function linksIn(name: string) {
  const area = await screen.findByRole('navigation', { name })
  return within(area)
    .getAllByRole('link')
    .map((link) => link.textContent)
}

it.each<[StaffRole, string[]]>([
  [
    'admin',
    [
      'Staf',
      'Model dan potongan',
      'Atur biaya model',
      'Beli alat',
      'Catat pemakaian alat',
      'Alat dan sisanya',
    ],
  ],
  [
    'fabric_warehouse',
    [
      'Terima bahan',
      'Catat potong',
      'Bahan dan sisanya',
      'Bahan masuk',
      'Supplier',
      'Model dan potongan',
    ],
  ],
  ['cutting', ['Catat potong', 'Model dan potongan', 'Serahkan ke jahit']],
  [
    'sewing',
    ['Serahkan ke penjahit', 'Terima setor', 'Kartu jahit', 'Bayar upah', 'Pekerja'],
  ],
  ['finishing', ['Terima setor', 'Catat kerja', 'Serahkan ke gudang']],
  [
    'cashier',
    ['Jual', 'Retur', 'Tutup kas', 'Surat jalan', 'Stok barang jadi', 'Stok opname'],
  ],
  [
    'distribution',
    [
      'Kirim barang',
      'Surat jalan',
      'Stok barang jadi',
      'Mutasi stok',
      'Stok awal',
      'Stok opname',
      'Pesanan baru',
    ],
  ],
  [
    'finance',
    [
      'Catat uang keluar',
      'Bayar tempo',
      'Buat slip gaji',
      'Bahan masuk',
      'Pembelian alat',
      'Supplier',
    ],
  ],
])('shows %s their own tasks', async (role, tasks) => {
  fakeSupabase({ brands: [sampleBrand({ roles: [role] })] }).keepSignedIn()
  openApp('/')
  expect(await linksIn('Tugas')).toEqual(tasks)
})

it('greets people by their username', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/')
  expect(await screen.findByRole('heading', { name: 'Halo, Rina' })).toBeVisible()
})

it('shows the tasks of every role someone has, once', async () => {
  fakeSupabase({
    brands: [sampleBrand({ is_owner: true, roles: ['admin', 'cashier'] })],
  }).keepSignedIn()
  openApp('/')
  expect(await linksIn('Tugas')).toEqual([
    'Laporan hari ini',
    'Kas hari ini',
    'Setujui staf',
    'Staf',
    'Model dan potongan',
    'Atur biaya model',
    'Beli alat',
    'Catat pemakaian alat',
    'Alat dan sisanya',
    'Jual',
    'Retur',
    'Tutup kas',
    'Surat jalan',
    'Stok barang jadi',
    'Stok opname',
  ])
})

it('gives only owners and admins the full menu', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/')
  expect(await linksIn('Menu bawah')).toEqual(['Beranda', 'Riwayat', 'Akun'])
  expect(await linksIn('Menu samping')).toEqual([
    'Beranda',
    'Riwayat',
    'Akun',
    'Jual',
    'Retur',
    'Tutup kas',
    'Surat jalan',
    'Stok barang jadi',
    'Stok opname',
  ])
})

it('lets an admin search the full menu', async () => {
  fakeSupabase({ brands: [sampleBrand({ roles: ['admin'] })] }).keepSignedIn()
  const user = openApp('/')
  const bar = await screen.findByRole('navigation', { name: 'Menu bawah' })
  await user.click(within(bar).getByRole('link', { name: 'Menu' }))
  const page = within(screen.getByRole('main'))
  await user.type(await page.findByLabelText('Cari menu'), 'SETOR')
  expect(screen.getAllByRole('link', { name: 'Terima setor' })).toHaveLength(2)
  expect(screen.getAllByRole('link', { name: 'Tutup kas' })).toHaveLength(1)
  await user.type(page.getByLabelText('Cari menu'), 'zzz')
  expect(screen.getByText('Tidak ada yang cocok')).toBeVisible()
})

it('leads from waiting work to its screen', async () => {
  fakeStaffScreen([]).state.waiting = [{ kind: 'staff_approval', amount: 2 }]
  const user = openApp('/')
  await user.click(await screen.findByRole('link', { name: '2 staf baru minta akses' }))
  expect(await screen.findByRole('heading', { name: 'Staf' })).toBeVisible()
})

it('says so when nothing is waiting', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/')
  expect(await screen.findByText('Tidak ada yang menunggu')).toBeVisible()
})

it('gives an owner every part of the app, settings included', async () => {
  fakeSupabase({ brands: [sampleBrand({ is_owner: true, roles: [] })] }).keepSignedIn()
  openApp('/')
  const links = await linksIn('Menu samping')
  expect(links).toEqual(expect.arrayContaining(['Jual', 'Staf', 'Pengaturan brand']))
})

it('offers another try when waiting work cannot load', async () => {
  const server = fakeSupabase()
  server.keepSignedIn()
  const user = openApp('/account')
  await screen.findByRole('heading', { name: 'Akun' })
  server.state.offline = true
  const bar = screen.getByRole('navigation', { name: 'Menu bawah' })
  await user.click(within(bar).getByRole('link', { name: 'Beranda' }))
  const retry = await screen.findByRole(
    'button',
    { name: 'Coba lagi' },
    { timeout: 3000 },
  )
  server.state.offline = false
  await user.click(retry)
  expect(await screen.findByText('Tidak ada yang menunggu')).toBeVisible()
})

it('does not know tasks that do not exist', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/tasks/nothing')
  expect(await screen.findByRole('heading', { name: 'Halaman tidak ada' })).toBeVisible()
})

it('explains why someone without a role sees nothing yet', async () => {
  fakeSupabase({ brands: [] }).keepSignedIn()
  openApp('/')
  expect(await screen.findByRole('heading', { name: 'Belum punya peran' })).toBeVisible()
  expect(screen.getByText('rina')).toBeVisible()
})

it('lets staff of two brands switch, and remembers it', async () => {
  const brands = [
    sampleBrand(),
    sampleBrand({ id: 'second', name: 'Brand Contoh Dua', roles: ['finance'] }),
  ]
  fakeSupabase({ brands }).keepSignedIn()
  const user = openApp('/account')
  await user.click(await screen.findByRole('button', { name: /Brand Contoh Satu/ }))
  await user.click(await screen.findByRole('button', { name: 'Brand Contoh Dua' }))
  expect(await screen.findByRole('button', { name: /Brand.*Contoh Dua/ })).toBeVisible()
  expect(await linksIn('Menu samping')).toContain('Bayar tempo')
  expect(localStorage.getItem('maryam-chosen-brand')).toBe('second')
})
