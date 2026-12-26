import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { namesShown } from '../../../tests/fake-masters'
import { openSales } from '../../../tests/fake-sales'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

it('lists sales, and filters them by day, way of paying and state', async () => {
  const { server, user } = openSales('/sales', {
    brand: { roles: ['finance'] },
  })
  const [first, second] = await namesShown('Penjualan')
  expect(first).toMatch(/Rp.700\.000Ani · ST-2612-0001 · 3 pcs · Tunai · Toko 1/)
  expect(second).toContain('Dibatalkan')
  expect(screen.queryByRole('link', { name: 'Jual' })).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.click(sheet.getByRole('checkbox', { name: 'QRIS' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Toko 2' }))
  await user.click(await sheet.findByRole('checkbox', { name: 'Rina' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Seri' }))
  await user.click(sheet.getByRole('checkbox', { name: 'Lunas' }))
  await user.click(sheet.getByRole('button', { name: 'Tampilkan' }))
  await waitFor(() =>
    expect(server.lastBody('list_sales')).toMatchObject({
      only_methods: ['qris'],
      only_location_ids: ['other'],
      only_staff_ids: ['rina'],
      only_units: ['color_set'],
      only_statuses: ['paid'],
      sort: 'newest',
    }),
  )
})

it('shows the sales as a table', async () => {
  const { user } = openSales('/sales')
  await namesShown('Penjualan')
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  const { headings, rows } = await tableShown('Penjualan')
  expect(headings).toContain('Total (Rp)')
  expect(rows).toHaveLength(2)
})

it('shows one sale with its change, goods and discount, then voids it', async () => {
  const { server, user } = openSales('/sales/sale')
  await screen.findByRole('heading', { name: 'ST-2612-0001' })
  expect(screen.getByText('Toko 1 · Ani')).toBeVisible()
  expect(screen.getAllByText(/^Rp.100\.000$/)).toHaveLength(2)
  const { headings, rows } = await tableShown('Barang')
  expect(headings).toEqual(expect.arrayContaining(['Warna', 'Ukuran']))
  expect(rows[0]?.name).not.toContain('Midi, ')
  expect(rows[0]?.cells).toEqual(expect.arrayContaining(['Midi']))
  expect(screen.getAllByText(/Harga biasa Rp.260\.000/)[0]).toBeVisible()
  expect(screen.getByText('Tunai, Laci Toko 1')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Batalkan penjualan' }))
  const dialog = within(await screen.findByRole('dialog'))
  await user.type(dialog.getByRole('textbox'), 'Salah barang')
  await user.click(dialog.getByRole('button', { name: /^Batalkan/ }))
  await waitFor(() =>
    expect(server.lastBody('void_sale')).toEqual({
      sale_id: 'sale',
      reason: 'Salah barang',
    }),
  )
  expect(await screen.findByText(/Dibatalkan Rina/)).toBeVisible()
})

it('says when a sale does not exist', async () => {
  const { server, user } = openSales('/sales')
  await namesShown('Penjualan')
  Object.assign(server.state.answers, { 'POST /rest/v1/rpc/get_sale': () => [[]] })
  await user.click(screen.getByRole('link', { name: /Ani/ }))
  expect(await screen.findByText('Data ini tidak ada')).toBeVisible()
})

it('sets the accounts of a store for transfer and QRIS', async () => {
  const { server, user } = openSales('/settings/locations/store', {
    brand: { roles: ['admin'] },
  })
  Object.assign(server.state.answers, {
    'GET /rest/v1/cash_accounts': () => [
      [
        { id: 'one', name: 'Rekening satu' },
        { id: 'two', name: 'Rekening dua' },
      ],
    ],
    'GET /rest/v1/store_accounts': () => [
      [{ transfer_account_id: null, qris_account_id: 'one' }],
    ],
    'POST /rest/v1/rpc/save_store_accounts': () => [null, 204],
  })
  await user.click(await screen.findByRole('tab', { name: 'Pembayaran' }))
  await screen.findAllByRole('option', { name: 'Rekening dua' })
  await waitFor(() => expect(screen.getByLabelText('Rekening QRIS')).toHaveValue('one'))
  await user.selectOptions(screen.getByLabelText('Rekening QRIS'), 'Rekening dua')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_store_accounts')).toMatchObject({
      location_id: 'store',
      qris_account_id: 'two',
    }),
  )
})
