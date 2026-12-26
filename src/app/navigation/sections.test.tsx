import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'
import { namesIn, signInAs } from '../../../tests/names-in'

it('explains every part of the menu in one sentence, on every phone', async () => {
  signInAs(['cashier'])
  const user = openApp('/')
  expect(await namesIn('navigation', 'Menu bawah')).toEqual([
    'Beranda',
    'Cari',
    'Menu',
    'Akun',
  ])
  const bar = await screen.findByRole('navigation', { name: 'Menu bawah' })
  await user.click(within(bar).getByRole('link', { name: 'Menu' }))
  const page = within(screen.getByRole('main'))
  const [, produk] = await page.findAllByRole('link', { name: 'Produk' })
  expect(produk).toHaveAccessibleDescription('Semua kode model, harga, dan stoknya.')
  expect(produk).toHaveAttribute('href', '/products')
})

it('keeps the pages of one kind of work together, with its actions as buttons', async () => {
  signInAs(['admin'])
  const user = openApp('/deductions')
  expect(await namesIn('navigation', 'Isi menu Upah & gaji')).toEqual([
    'Bayar upah',
    'Pekerja',
    'Kasbon',
    'Bonus dan denda',
    'Potong upah',
  ])
  expect(screen.getByText('Potong upah untuk jahitan yang rusak permanen.')).toBeVisible()
  const menu = within(screen.getByRole('list', { name: 'Semua menu' }))
  const isHere = (name: string) =>
    menu.getByRole('link', { name }).getAttribute('aria-current') === 'page'
  expect([isHere('Upah & gaji'), isHere('Upah'), isHere('Kasbon')]).toEqual([
    true,
    true,
    false,
  ])
  await user.click(menu.getByRole('link', { name: 'Alat' }))
  expect(await namesIn('navigation', 'Isi menu Bahan & alat')).toEqual([
    'Alat',
    'Pembelian alat',
    'Pemakaian alat',
    'Stok awal',
    'Beli alat',
    'Catat pemakaian alat',
  ])
  expect([isHere('Bahan & alat'), isHere('Alat'), isHere('Bahan')]).toEqual([
    true,
    true,
    false,
  ])
  expect(isHere('Upah & gaji')).toBe(false)
})

it('keeps the shortcut of the work in sight while a record is made', async () => {
  signInAs(['cutting'])
  openApp('/cutting')
  const menu = within(await screen.findByRole('list', { name: 'Semua menu' }))
  expect(menu.getByRole('link', { name: 'Catat potong' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  expect(menu.getByRole('link', { name: 'Kartu WO' })).not.toHaveAttribute('aria-current')
})

it('does not repeat the big button of the list in the bar above it', async () => {
  signInAs(['finance'])
  const user = openApp('/finance')
  expect(await namesIn('navigation', 'Isi menu Keuangan')).not.toContain('Catat uang')
  expect(screen.getByRole('link', { name: 'Catat uang' })).toBeVisible()
  const bar = within(screen.getByRole('navigation', { name: 'Isi menu Keuangan' }))
  await user.click(bar.getByRole('link', { name: 'Kategori uang' }))
  await screen.findByRole('heading', { name: 'Kategori uang' })
  expect(await namesIn('navigation', 'Isi menu Keuangan')).toContain('Catat uang')
})

it('leaves out the links someone may not use', async () => {
  signInAs(['finance'])
  openApp('/supplies')
  expect(await namesIn('navigation', 'Isi menu Bahan & alat')).toEqual([
    'Alat',
    'Pembelian alat',
    'Pemakaian alat',
    'Stok awal',
  ])
})

it.each([
  ['/tasks/sell', 'Menu'],
  ['/history', 'Halo, Rina'],
])('takes the old address %s somewhere useful', async (address, heading) => {
  fakeSupabase().keepSignedIn()
  openApp(address)
  expect(await screen.findByRole('heading', { name: heading })).toBeVisible()
})
