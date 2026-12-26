import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'
import { namesIn, signInAs } from '../../../tests/names-in'

const everySection = [
  'Produk',
  'Bahan',
  'Alat',
  'Supplier',
  'Potong',
  'Jahit',
  'Finishing',
  'Upah',
  'Kasir',
  'Kirim barang',
  'Keuangan',
  'Laporan',
  'Staf',
  'Pengaturan',
]

it.each<[StaffRole, { shortcuts: string[]; menu: string[] }]>([
  [
    'admin',
    {
      shortcuts: ['Produk', 'Staf', 'Beli alat', 'Catat pemakaian alat', 'Alat'],
      menu: everySection.filter((name) => name !== 'Keuangan'),
    },
  ],
  [
    'fabric_warehouse',
    {
      shortcuts: [
        'Terima bahan',
        'Catat potong',
        'Kartu WO',
        'Bahan',
        'Bahan masuk',
        'Supplier',
        'Produk',
      ],
      menu: ['Produk', 'Bahan', 'Supplier', 'Potong'],
    },
  ],
  [
    'cutting',
    {
      shortcuts: ['Catat potong', 'Kartu WO', 'Produk', 'Bahan'],
      menu: ['Produk', 'Bahan', 'Potong'],
    },
  ],
  [
    'sewing',
    {
      shortcuts: [
        'Serahkan ke penjahit',
        'Terima setoran',
        'Kartu jahit',
        'Bayar upah',
        'Kasbon',
        'Pekerja',
      ],
      menu: ['Jahit', 'Finishing', 'Upah'],
    },
  ],
  [
    'finishing',
    {
      shortcuts: ['Catat pekerjaan', 'Serahkan barang', 'Di finishing', 'Upah berjalan'],
      menu: ['Produk', 'Finishing', 'Kirim barang'],
    },
  ],
  [
    'cashier',
    {
      shortcuts: [
        'Jual',
        'Penjualan',
        'Tutup kas',
        'Surat jalan',
        'Produk',
        'Stok opname',
      ],
      menu: ['Produk', 'Kasir', 'Kirim barang'],
    },
  ],
  [
    'distribution',
    {
      shortcuts: [
        'Pesanan baru',
        'Pesanan',
        'Kirim barang',
        'Surat jalan',
        'Serah ke gudang',
        'Produk',
        'Stok opname',
      ],
      menu: ['Produk', 'Finishing', 'Kirim barang'],
    },
  ],
  [
    'finance',
    {
      shortcuts: [
        'Kas',
        'Catat uang',
        'Tempo supplier',
        'Saldo',
        'Pesanan',
        'Bahan masuk',
        'Pembelian alat',
        'Supplier',
        'Laporan penjualan',
      ],
      menu: [
        'Produk',
        'Bahan',
        'Alat',
        'Supplier',
        'Jahit',
        'Finishing',
        'Upah',
        'Kasir',
        'Kirim barang',
        'Keuangan',
        'Laporan',
      ],
    },
  ],
])('shows %s only what they can use', async (role, { shortcuts, menu }) => {
  signInAs([role])
  openApp('/')
  expect(await namesIn('navigation', 'Tugas')).toEqual(shortcuts)
  expect(await namesIn('list', 'Semua menu')).toEqual(menu)
})

it('gives an owner every part and a home page without empty places', async () => {
  signInAs([], true)
  openApp('/')
  expect(await namesIn('list', 'Semua menu')).toEqual(everySection)
  expect(await screen.findByText('Tidak ada')).toBeVisible()
  const names = await namesIn('navigation', 'Tugas')
  expect(names.map((name) => name?.replace(/\s/g, ' '))).toEqual([
    'Produk',
    'Penjualan hari ini Rp 0',
    'Laba bulan ini Rp 0',
    'Total kas Rp 0',
    'Alat menipis Tidak ada',
    'Penjualan',
    'Laporan laba',
    'Kas',
    'Bayar upah',
    'Pesanan',
    'Surat jalan',
    'Staf',
  ])
})

it('greets people by their username', async () => {
  fakeSupabase().keepSignedIn()
  openApp('/')
  expect(await screen.findByRole('heading', { name: 'Halo, Rina' })).toBeVisible()
})

it('shows the shortcuts of every role someone has, once', async () => {
  signInAs(['cashier', 'distribution'])
  openApp('/')
  expect(await namesIn('navigation', 'Tugas')).toEqual([
    'Jual',
    'Penjualan',
    'Tutup kas',
    'Surat jalan',
    'Produk',
    'Stok opname',
    'Pesanan baru',
    'Pesanan',
    'Kirim barang',
    'Serah ke gudang',
  ])
})

it('explains why someone without a role sees nothing yet', async () => {
  fakeSupabase({ brands: [] }).keepSignedIn()
  openApp('/')
  expect(await screen.findByRole('heading', { name: 'Belum punya peran' })).toBeVisible()
  expect(screen.getByText('rina')).toBeVisible()
})
