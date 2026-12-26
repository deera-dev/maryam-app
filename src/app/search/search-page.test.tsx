import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { fakeSupabase, openApp, sampleBrand } from '../../../tests/fake-supabase'
import { namesIn } from '../../../tests/names-in'
import type { FoundRecord, SearchKind } from './search-requests'

const path = '/rest/v1/rpc/search_everything'

function sampleRecord(changes: Partial<FoundRecord> = {}): FoundRecord {
  return {
    kind: 'product',
    id: 'm1',
    code: null,
    title: 'W-002-VCS',
    detail: null,
    happened_on: null,
    state: 'in_use',
    distance: 0,
    total: 1,
    is_guess: false,
    ...changes,
  }
}

type Asked = { search: string; only_kind?: SearchKind; page_size?: number }

function fakeSearch(
  answer: (body: Asked) => FoundRecord[],
  roles: StaffRole[] = ['admin'],
) {
  const server = fakeSupabase({
    brands: [sampleBrand({ roles })],
    answers: { [`POST ${path}`]: (body) => [answer(body)] },
  })
  server.keepSignedIn()
  return server
}

const field = () => screen.findByLabelText('Cari apa saja')

it('starts from the bar at the bottom, ready to type, with the daily pages', async () => {
  fakeSearch(() => [], ['cashier'])
  const user = openApp('/')
  const bar = await screen.findByRole('navigation', { name: 'Menu bawah' })
  await user.click(within(bar).getByRole('link', { name: 'Cari' }))
  expect(await field()).toHaveFocus()
  expect(await namesIn('list', 'Sering dipakai')).toEqual([
    'Jual',
    'Penjualan',
    'Tutup kas',
    'Surat jalan',
    'Produk',
    'Stok opname',
  ])
})

it('finds records and features together, and remembers the words on the way back', async () => {
  const server = fakeSearch(() => [
    sampleRecord({ kind: 'worker', id: 'w1', title: 'Dodi', code: '12', distance: 1 }),
    sampleRecord({
      kind: 'cash_advance',
      id: 'w1',
      title: 'Dodi',
      code: '12',
      distance: 0,
    }),
  ])
  const user = openApp('/search')
  await user.type(await field(), 'mau kasbon dodi')
  const advance = await screen.findByRole('list', { name: 'Kasbon' })
  expect(within(advance).getByRole('link', { name: /^Dodi ?Kode 12$/ })).toHaveAttribute(
    'href',
    '/cash-advances/w1',
  )
  const groups = screen
    .getAllByRole('heading', { level: 2 })
    .map((row) => row.textContent)
  expect(groups).toEqual(['Kasbon', 'Pekerja'])
  expect(server.sent(path)[0]?.body).toMatchObject({
    search: 'kasbon dodi',
    kind_words: { cash_advance: expect.stringContaining('hutang') },
  })
  expect(user.history.location.href).toBe('/search?q=mau+kasbon+dodi')

  await user.clear(await field())
  await user.type(await field(), 'terima kain')
  expect(await screen.findByRole('link', { name: 'Terima bahan' })).toHaveAttribute(
    'href',
    '/fabrics/receive',
  )
})

it('says where a record stands and shows the rest of a kind on request', async () => {
  const card = (number: number, changes: Partial<FoundRecord> = {}) =>
    sampleRecord({
      kind: 'sewing_card',
      id: `c${number}`,
      title: 'W-002-VCS · Midi',
      code: `KJ-${number}`,
      detail: 'Dodi',
      happened_on: '2026-12-24',
      total: 120,
      ...changes,
    })
  const server = fakeSearch(({ only_kind }) =>
    only_kind ? [card(1), card(2), card(3, { state: 'voided' })] : [card(1)],
  )
  const user = openApp('/search?q=w-002')
  const cards = await screen.findByRole('list', { name: 'Kartu jahit' })
  expect(within(cards).getByRole('link')).toHaveTextContent(/KJ-1 · Dodi · .*24 Des/)
  await user.click(within(cards).getByRole('button', { name: 'Lihat semua 120' }))
  expect(await within(cards).findByText('Dibatalkan')).toBeVisible()
  expect(within(cards).getByText(/Ini 3 dari 120/)).toBeVisible()
  expect(server.sent(path).at(-1)?.body).toMatchObject({
    only_kind: 'sewing_card',
    page_size: 100,
  })
  await user.click(within(cards).getByRole('button', { name: 'Lihat lebih sedikit' }))
  expect(within(cards).getAllByRole('link')).toHaveLength(1)
})

it('marks a guess, and helps when nothing fits', async () => {
  fakeSearch(({ search }) =>
    search === 'wulndari'
      ? [
          sampleRecord({ kind: 'worker', title: 'Wulandari', is_guess: true }),
          sampleRecord({
            kind: 'delivery_note',
            id: 'd1',
            title: 'Toko Contoh',
            detail: 'Gudang',
            code: 'SJ-1',
            state: 'archived',
          }),
        ]
      : [],
  )
  const user = openApp('/search?q=wulndari')
  expect(await screen.findByText(/Mungkin ini maksudnya/)).toBeVisible()
  expect(screen.getByRole('link', { name: /SJ-1 · dari Gudang/ })).toBeVisible()
  await user.clear(await field())
  await user.type(await field(), 'zzzz')
  expect(await screen.findByText('Tidak ada yang cocok')).toBeVisible()
})

it('shows every matching feature on request', async () => {
  fakeSearch(() => [])
  const user = openApp('/search?q=stok')
  const features = await screen.findByRole('list', { name: 'Menu dan fitur' })
  expect(within(features).getAllByRole('link')).toHaveLength(4)
  await user.click(within(features).getByRole('button', { name: /^Lihat semua/ }))
  expect(within(features).getAllByRole('link').length).toBeGreaterThan(4)
})

it('works from the keyboard on a laptop', async () => {
  fakeSearch(() => [sampleRecord()])
  const user = openApp('/account')
  await screen.findByRole('heading', { name: 'Akun' })
  await user.keyboard('{Control>}k{/Control}')
  await user.type(await field(), 'produk{Enter}')
  await waitFor(() => expect(document.activeElement).toHaveAttribute('href', '/products'))
  await user.keyboard('{ArrowDown}{ArrowUp}{ArrowUp}')
  expect(await field()).toHaveFocus()
  await user.keyboard('{ArrowUp}{Control>}k{/Control}x')
  expect(await field()).toHaveValue('x')
})

it('opens the only result with one Enter', async () => {
  fakeSearch(() => [sampleRecord({ kind: 'supplier', id: 's1', title: 'Toko Contoh' })])
  const user = openApp('/search')
  await user.type(await field(), 'contoh{Enter}')
  await waitFor(() => expect(user.history.location.pathname).toBe('/suppliers/s1'))
})

it('opens the sheet of a setting straight away', async () => {
  fakeSearch(() => [])
  const user = openApp('/search?q=ganti+password')
  await user.click(await screen.findByRole('link', { name: 'Ganti kata sandi' }))
  expect(await screen.findByRole('dialog', { name: 'Ganti kata sandi' })).toBeVisible()
  await user.keyboard('{Escape}')
  await waitFor(() => expect(user.history.location.pathname).toBe('/search'))
})

it('offers another try when the search fails', async () => {
  const server = fakeSearch(() => [sampleRecord()])
  const user = openApp('/search')
  await field()
  server.state.offline = true
  await user.type(await field(), 'w-002')
  const retry = await screen.findByRole(
    'button',
    { name: 'Coba lagi' },
    { timeout: 4000 },
  )
  server.state.offline = false
  await user.click(retry)
  expect(await screen.findByRole('link', { name: 'W-002-VCS' })).toBeVisible()
})
