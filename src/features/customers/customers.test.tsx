import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openCustomers } from '../../../tests/fake-customers'
import { namesShown } from '../../../tests/fake-masters'
import { showCards } from '../../../tests/show-cards'
import { tableShown } from '../../../tests/table-shown'

beforeEach(showCards)

it('lists everyone who bought, wherever they did', async () => {
  const { server, user } = openCustomers('/customers', 'finance')
  expect(await namesShown('Pembeli')).toEqual([
    'Bu Ani0812 0000 1111 · Online · Toko · Rp 750.000 · terakhir 25 Des 2026 · Kurang Rp 120.000',
    'Bu Dewi0812000 · Reseller · Contoh Timur · Rp 750.000 · terakhir 25 Des 2026 · Kurang Rp 120.000',
  ])
  expect(screen.queryByRole('link', { name: 'Tambah pembeli' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /^Filter/ }))
  await user.click(await screen.findByText('Contoh Barat'))
  await user.click(screen.getByText('Masih ada yang belum dibayar'))
  await waitFor(() =>
    expect(server.lastBody('list_customers')).toMatchObject({
      sort: 'last_bought',
      only_regions: ['Contoh Barat'],
      only_unpaid: true,
    }),
  )
})

it('compares buyers in a table', async () => {
  const { user } = openCustomers('/customers')
  await user.click(await screen.findByRole('button', { name: 'Tabel' }))
  const { headings, rows } = await tableShown('Pembeli')
  expect(headings).toEqual([
    'Pembeli',
    'Nomor HP',
    'Terakhir belanja',
    'Berapa kali belanja',
    'Total belanja (Rp)',
    'Belum dibayar (Rp)',
  ])
  expect(rows[0]?.cells).toEqual([
    '0812 0000 1111',
    '25 Des 2026',
    '3',
    '750.000',
    '120.000',
  ])
  await user.click(await screen.findByRole('button', { name: 'Daftar' }))
})

it('keeps the list away from cashiers', async () => {
  openCustomers('/customers', 'cashier')
  expect(await screen.findByText(/Belum ada izin/)).toBeVisible()
})

it('adds a buyer', async () => {
  const { server, user } = openCustomers('/customers/new', 'distribution')
  await user.type(await screen.findByLabelText('Nama pembeli'), 'Bu Contoh')
  await user.type(screen.getByLabelText('Nomor HP'), '0812 3456 7890')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_customer')).toMatchObject({
      name: 'Bu Contoh',
      phone: '0812 3456 7890',
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/customers'))
})

it('says that a number belongs to someone else', async () => {
  const { server, user } = openCustomers('/customers/new', 'distribution')
  server.state.answers['POST /rest/v1/rpc/save_customer'] = () => [
    { code: '23505', message: 'duplicate key "customers_brand_id_phone_key"' },
    409,
  ]
  await user.type(await screen.findByLabelText('Nama pembeli'), 'Bu Contoh')
  await user.type(screen.getByLabelText('Nomor HP'), '081200001111')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/sudah dipakai pembeli lain/)).toBeVisible()
})

it('shows what someone bought, returned and still owes', async () => {
  const { user } = openCustomers('/customers/ani')
  const bought = within(await screen.findByRole('list', { name: 'Belanja' }))
  expect(bought.getByRole('link', { name: /PS-2612-0001/ })).toBeVisible()
  expect(bought.getByRole('link', { name: /ST-2612-0001/ })).toBeVisible()
  expect(bought.getByRole('link', { name: /^-Rp.100\.000/ })).toBeVisible()
  expect(screen.getByText('Total belanja')).toBeVisible()
  expect(screen.getByText('0813 0000 2222')).toBeVisible()
  await user.click(screen.getByRole('link', { name: 'Pesanan baru' }))
  expect(await screen.findByLabelText('Alamat')).toHaveValue('Jalan Contoh 7')
  expect(screen.getByText('Bu Ani')).toBeVisible()
})

it('opens store purchases only for who may see sales', async () => {
  openCustomers('/customers/ani', 'distribution')
  const bought = within(await screen.findByRole('list', { name: 'Belanja' }))
  expect(bought.getByText(/ST-2612-0001/)).toBeVisible()
  expect(bought.queryByRole('link', { name: /ST-2612-0001/ })).not.toBeInTheDocument()
})

it('joins two entries of one person and takes them apart again', async () => {
  const { server, user } = openCustomers('/customers/ani')
  await user.click(await screen.findByRole('tab', { name: 'Isi' }))
  await user.click(await screen.findByRole('button', { name: 'Pisahkan' }))
  await waitFor(() =>
    expect(server.lastBody('separate_customer')).toEqual({ customer_id: 'ani-old' }),
  )
  await user.click(screen.getByRole('button', { name: 'Gabungkan' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Gabungkan' }))
  await user.click(await sheet.findByRole('button', { name: /Bu Dewi/ }))
  expect(sheet.getByText(/Bu Dewi dan Bu Ani jadi satu pembeli/)).toBeVisible()
  await user.click(sheet.getByRole('button', { name: 'Gabungkan sekarang' }))
  await waitFor(() =>
    expect(server.lastBody('merge_customers')).toEqual({
      kept_id: 'ani',
      merged_id: 'dewi-person',
    }),
  )
  await waitFor(() =>
    expect(user.history.location.pathname).toBe('/customers/dewi-person'),
  )
})

it('sends the details of a reseller to the list of resellers', async () => {
  const { user } = openCustomers('/customers/dewi-person')
  await user.click(await screen.findByRole('tab', { name: 'Isi' }))
  expect(screen.queryByLabelText('Nama pembeli')).not.toBeInTheDocument()
  await user.click(await screen.findByRole('link', { name: 'Bu Dewi · Contoh Timur' }))
  await user.click(await screen.findByRole('link', { name: 'Riwayat belanja pembeli' }))
  await waitFor(() =>
    expect(user.history.location.pathname).toBe('/customers/dewi-person'),
  )
})
