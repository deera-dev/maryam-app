import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { openApp } from '../../../tests/fake-supabase'
import { namesIn, signInAs } from '../../../tests/names-in'

const materials = ['Bahan & alat', 'Bahan', 'Alat', 'Supplier']
const production = ['Produksi', 'Kartu WO', 'Catat potong', 'Jahit', 'Finishing']
const adminMenu = [
  'Produk',
  ...production,
  ...materials,
  'Kirim & pesanan',
  'Kasir',
  'Upah & gaji',
  'Upah',
  'Kasbon',
  'Laporan',
  'Pengaturan',
  'Akun staf',
]
const ownerMenu = adminMenu.flatMap((name) => {
  if (name === 'Upah') return ['Upah', 'Gaji staf']
  return name === 'Laporan' ? ['Keuangan', 'Laporan'] : [name]
})

it.each<[StaffRole, { shortcuts: string[]; menu: string[] }]>([
  [
    'admin',
    {
      shortcuts: ['Produk', 'Staf', 'Beli alat', 'Catat pemakaian alat', 'Alat'],
      menu: adminMenu,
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
      menu: [
        'Produk',
        'Produksi',
        'Kartu WO',
        'Catat potong',
        'Bahan & alat',
        'Bahan',
        'Supplier',
      ],
    },
  ],
  [
    'cutting',
    {
      shortcuts: ['Catat potong', 'Kartu WO', 'Produk', 'Bahan'],
      menu: ['Produk', 'Produksi', 'Kartu WO', 'Catat potong', 'Bahan & alat'],
    },
  ],
  [
    'sewing',
    {
      shortcuts: [
        'Terima setoran',
        'Bikin kartu jahit',
        'Kartu jahit',
        'Bayar upah',
        'Kasbon',
        'Pekerja',
      ],
      menu: ['Produksi', 'Jahit', 'Finishing', 'Upah & gaji', 'Upah', 'Kasbon'],
    },
  ],
  [
    'finishing',
    {
      shortcuts: [
        'Catat pekerjaan',
        'Serahkan ke gudang',
        'Di finishing',
        'Upah berjalan',
      ],
      menu: ['Produk', 'Produksi', 'Finishing', 'Kirim & pesanan'],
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
      menu: ['Produk', 'Kirim & pesanan', 'Kasir'],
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
        'Serahan ke gudang',
        'Produk',
        'Stok opname',
      ],
      menu: ['Produk', 'Produksi', 'Finishing', 'Kirim & pesanan'],
    },
  ],
  [
    'finance',
    {
      shortcuts: [
        'Uang masuk keluar',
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
        'Produksi',
        'Jahit',
        'Finishing',
        ...materials,
        'Kirim & pesanan',
        'Kasir',
        'Upah & gaji',
        'Upah',
        'Kasbon',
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
  expect(await namesIn('list', 'Semua menu')).toEqual(ownerMenu)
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
    'Uang masuk keluar',
    'Bayar upah',
    'Pesanan',
    'Surat jalan',
    'Staf',
  ])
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
    'Serahan ke gudang',
  ])
})
