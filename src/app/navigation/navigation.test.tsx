import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'
import { namesIn, signInAs } from '../../../tests/names-in'

const everySection = [
  'Produk',
  'Bahan',
  'Alat',
  'Supplier',
  'Potong',
  'Jahit',
  'Upah',
  'Kirim barang',
  'Staf',
  'Pengaturan',
]

it.each<[StaffRole, { shortcuts: string[]; menu: string[] }]>([
  [
    'admin',
    {
      shortcuts: [
        'Staf',
        'Model dan potongan',
        'Beli alat',
        'Catat pemakaian alat',
        'Alat',
      ],
      menu: everySection,
    },
  ],
  [
    'fabric_warehouse',
    {
      shortcuts: [
        'Terima bahan',
        'Catat potong',
        'Bahan',
        'Bahan masuk',
        'Supplier',
        'Model dan potongan',
      ],
      menu: ['Produk', 'Bahan', 'Supplier', 'Potong'],
    },
  ],
  [
    'cutting',
    {
      shortcuts: ['Catat potong', 'Model dan potongan', 'Bahan'],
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
      menu: ['Jahit', 'Upah'],
    },
  ],
  [
    'finishing',
    {
      shortcuts: ['Stok barang jadi', 'Surat jalan'],
      menu: ['Produk', 'Kirim barang'],
    },
  ],
  [
    'cashier',
    {
      shortcuts: ['Surat jalan', 'Stok barang jadi', 'Stok opname'],
      menu: ['Produk', 'Kirim barang'],
    },
  ],
  [
    'distribution',
    {
      shortcuts: ['Kirim barang', 'Surat jalan', 'Stok barang jadi', 'Stok opname'],
      menu: ['Produk', 'Kirim barang'],
    },
  ],
  [
    'finance',
    {
      shortcuts: ['Bahan masuk', 'Pembelian alat', 'Supplier'],
      menu: ['Produk', 'Bahan', 'Alat', 'Supplier', 'Jahit', 'Upah', 'Kirim barang'],
    },
  ],
])('shows %s only what they can use', async (role, { shortcuts, menu }) => {
  signInAs([role])
  openApp('/')
  expect(await namesIn('navigation', 'Tugas')).toEqual(shortcuts)
  expect(await namesIn('list', 'Semua menu')).toEqual(menu)
})

it('gives an owner all ten parts and a home page without empty places', async () => {
  signInAs([], true)
  openApp('/')
  expect(await namesIn('list', 'Semua menu')).toEqual(everySection)
  expect(await namesIn('navigation', 'Tugas')).toEqual([
    'Model dan potongan',
    'Stok barang jadi',
    'Bayar upah',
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
    'Surat jalan',
    'Stok barang jadi',
    'Stok opname',
    'Kirim barang',
  ])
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
  expect(await namesIn('list', 'Semua menu')).toContain('Supplier')
  expect(localStorage.getItem('maryam-chosen-brand')).toBe('second')
})
