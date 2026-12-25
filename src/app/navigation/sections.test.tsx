import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeSupabase, openApp } from '../../../tests/fake-supabase'
import { namesIn, signInAs } from '../../../tests/names-in'

it('explains every part of the menu in one sentence, on every phone', async () => {
  signInAs(['cashier'])
  const user = openApp('/')
  expect(await namesIn('navigation', 'Menu bawah')).toEqual(['Beranda', 'Menu', 'Akun'])
  const bar = await screen.findByRole('navigation', { name: 'Menu bawah' })
  await user.click(within(bar).getByRole('link', { name: 'Menu' }))
  const page = within(screen.getByRole('main'))
  const [, produk] = await page.findAllByRole('link', { name: 'Produk' })
  expect(produk).toHaveAccessibleDescription('Semua kode model, harga, dan stoknya.')
  expect(produk).toHaveAttribute('href', '/products')
})

it('finds a page inside a part by its name', async () => {
  signInAs(['admin'])
  const user = openApp('/menu')
  const search = await screen.findByLabelText('Cari menu')
  const found = async () => {
    const [, results] = await screen.findAllByRole('list', { name: 'Semua menu' })
    return within(results as HTMLElement)
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
  }
  await user.type(search, 'SETOR')
  expect(await found()).toEqual(['/sewing-cards', '/sewing/scan'])
  await user.clear(search)
  await user.type(search, 'kasbon')
  expect(await found()).toEqual(['/cash-advances'])
  await user.type(search, 'zzz')
  expect(screen.getByText('Tidak ada yang cocok')).toBeVisible()
})

it('keeps the pages of one part together, with its actions as buttons', async () => {
  signInAs(['admin'])
  const user = openApp('/deductions')
  expect(await namesIn('navigation', 'Isi menu Upah')).toEqual([
    'Bayar upah',
    'Pekerja',
    'Kasbon',
    'Bonus dan denda',
    'Potongan barang rusak',
  ])
  expect(screen.getByText('Potong upah untuk jahitan yang rusak permanen.')).toBeVisible()
  const menu = within(screen.getByRole('list', { name: 'Semua menu' }))
  expect(menu.getByRole('link', { name: 'Upah' })).toHaveAttribute('aria-current', 'page')
  await user.click(menu.getByRole('link', { name: 'Alat' }))
  expect(await namesIn('navigation', 'Isi menu Alat')).toEqual([
    'Alat',
    'Pembelian alat',
    'Pemakaian alat',
    'Beli alat',
    'Catat pemakaian alat',
  ])
  expect(menu.getByRole('link', { name: 'Upah' })).not.toHaveAttribute('aria-current')
})

it('leaves out the links someone may not use', async () => {
  signInAs(['finance'])
  openApp('/supplies')
  expect(await namesIn('navigation', 'Isi menu Alat')).toEqual([
    'Alat',
    'Pembelian alat',
    'Pemakaian alat',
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
