import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { openOrders } from '../../../../tests/fake-orders'

type Opened = ReturnType<typeof openOrders>

beforeEach(() => localStorage.clear())

async function pickModel(user: Opened['user']) {
  await user.click(await screen.findByRole('button', { name: 'Kode model' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih kode model' }))
  await user.click(await sheet.findByRole('button', { name: /W-002-WLF/ }))
  await user.click(sheet.getByRole('button', { name: 'Selesai, 1 dipilih' }))
  return within(await screen.findByRole('region', { name: 'W-002-WLF' }))
}

it('records an order of a reseller by set, with the price of each size', async () => {
  const { server, user } = openOrders('/orders/new', 'distribution')
  await user.click(await screen.findByRole('button', { name: 'Reseller' }))
  const people = within(await screen.findByRole('dialog', { name: 'Pilih reseller' }))
  await user.click(await people.findByRole('button', { name: /Bu Dewi/ }))
  expect(await screen.findByText('Bu Dewi · Contoh Timur')).toBeVisible()

  const goods = await pickModel(user)
  const sets = within(await goods.findByRole('group', { name: 'Jual per seri' }))
  expect(sets.getByText(/Ada 3 seri/)).toBeVisible()
  expect(sets.getByText(/Belum ada harga/)).toBeVisible()
  await user.type(sets.getByLabelText('Midi'), '2')
  expect(goods.getByText('4 pcs · Rp 400.000')).toBeVisible()
  await user.type(screen.getByLabelText('Potongan harga'), '50000')
  await user.type(screen.getByLabelText('Ongkir'), '20000')
  expect(screen.getByText('Rp 370.000')).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_sales_order')).toMatchObject({
      kind: 'regional',
      reseller_id: 'dewi',
      location_id: 'warehouse',
      total_price: 370_000,
      discount: 50_000,
      shipping_fee: 20_000,
      lines: [
        {
          product_item_id: 'black-midi',
          unit: 'color_set',
          quantity: 2,
          price: 100_000,
        },
        {
          product_item_id: 'white-midi',
          unit: 'color_set',
          quantity: 2,
          price: 100_000,
        },
      ],
    }),
  )
  expect(server.lastBody('save_sales_order')).not.toHaveProperty('paid_into')
  await waitFor(() =>
    expect(user.history.location.pathname).toMatch(/^\/orders\/[0-9a-f-]{36}$/),
  )
})

it('records a paid online order by the piece, and asks for a price that is missing', async () => {
  const { server, user } = openOrders('/orders/new', 'distribution')
  await user.click(await screen.findByRole('radio', { name: 'Online' }))
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findAllByText('Isi dulu bagian ini.')).not.toHaveLength(0)
  await user.type(screen.getByLabelText('Nama pembeli'), 'Pembeli contoh')

  const goods = await pickModel(user)
  await user.click(await goods.findByRole('button', { name: 'Tambah satuan' }))
  const black = within(goods.getByRole('group', { name: '1 · Hitam' }))
  await user.type(black.getByLabelText('Jumbo'), '3')
  expect(black.getByText('Hanya ada 2')).toBeVisible()
  const prices = within(goods.getByRole('group', { name: 'Harga per pcs' }))
  await user.type(prices.getByLabelText('Jumbo'), '150000')
  expect(goods.getByText('3 pcs · Rp 450.000')).toBeVisible()
  await user.click(screen.getByRole('radio', { name: 'Sudah lunas' }))
  await screen.findByRole('option', { name: 'Laci depan' })
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_sales_order')).toMatchObject({
      kind: 'online',
      customer_name: 'Pembeli contoh',
      paid_into: 'drawer',
      total_price: 450_000,
      lines: [{ product_item_id: 'black-jumbo', unit: 'single_piece', price: 150_000 }],
    }),
  )
})

it('sells a set without the color that has run out', async () => {
  const { server, user } = openOrders('/orders/new?reseller=dewi', 'distribution')
  expect(await screen.findByText('Bu Dewi · Contoh Timur')).toBeVisible()
  const goods = await pickModel(user)
  await user.type(await goods.findByLabelText('Midi'), '4')
  expect(goods.getByText('Kurang: 2 · Putih (1 pcs)')).toBeVisible()
  const colors = within(goods.getByRole('group', { name: 'Warna di seri Midi' }))
  await user.click(colors.getByText('2 · Putih'))
  expect(goods.queryByText(/^Kurang/)).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_sales_order')).toMatchObject({
      reseller_id: 'dewi',
      total_price: 400_000,
      lines: [{ product_item_id: 'black-midi', unit: 'color_set', quantity: 4 }],
    }),
  )
})

it('takes a code out of the order again', async () => {
  const { user } = openOrders('/orders/new', 'distribution')
  const goods = await pickModel(user)
  await user.click(await goods.findByRole('button', { name: 'Ubah harga' }))
  expect(goods.getByText('Harga biasa Rp 100.000')).toBeVisible()
  await user.click(goods.getByRole('button', { name: 'Keluarkan W-002-WLF' }))
  expect(screen.queryByRole('region', { name: 'W-002-WLF' })).not.toBeInTheDocument()
})

it('changes an order that is still new', async () => {
  const { server, user } = openOrders('/orders/order/edit')
  const goods = within(await screen.findByRole('region', { name: 'W-002-WLF' }))
  const sets = within(await goods.findByRole('group', { name: 'Jual per seri' }))
  expect(sets.getByLabelText('Midi')).toHaveValue('2')
  expect(screen.queryByRole('radio', { name: 'Sudah lunas' })).not.toBeInTheDocument()
  await user.clear(sets.getByLabelText('Midi'))
  await user.type(sets.getByLabelText('Midi'), '3')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_sales_order')).toMatchObject({
      sales_order_id: 'order',
      total_price: 770_000,
      discount: 50_000,
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/orders/order'))
})

it('keeps a packed order as it is', async () => {
  openOrders('/orders/order/edit', 'admin', { status: 'packed' })
  expect(await screen.findByText(/sudah dikemas tidak bisa diubah/)).toBeVisible()
})

it('fills in a buyer who ordered before, after a few letters', async () => {
  const { server, user } = openOrders('/orders/new', 'distribution')
  await user.click(await screen.findByRole('radio', { name: 'Online' }))
  await user.type(screen.getByLabelText('Nama pembeli'), 'ani')
  await user.click(await screen.findByRole('button', { name: /Bu Ani.*Jalan Contoh 7/ }))
  expect(screen.queryByLabelText('Nama pembeli')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Nomor HP')).toHaveValue('0812 0000 1111')
  expect(screen.getByLabelText('Alamat')).toHaveValue('Jalan Contoh 7')
  const goods = await pickModel(user)
  await user.type(await goods.findByLabelText('Midi'), '1')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_sales_order')).toMatchObject({
      customer_id: 'ani',
      customer_name: 'Bu Ani',
      phone: '0812 0000 1111',
    }),
  )
})

it('recognises a number, and lets go of a wrong buyer', async () => {
  const { user } = openOrders('/orders/new', 'distribution')
  await user.click(await screen.findByRole('radio', { name: 'Online' }))
  await user.type(screen.getByLabelText('Nomor HP'), '081200001111')
  await user.click(await screen.findByRole('button', { name: /Bu Ani/ }))
  await user.click(screen.getByRole('button', { name: 'Ganti' }))
  expect(await screen.findByLabelText('Nama pembeli')).toHaveValue('')
  expect(screen.getByLabelText('Nomor HP')).toHaveValue('')
})

it('chooses the reseller that was added on the way', async () => {
  const { server, user } = openOrders('/orders/new', 'distribution')
  await user.click(await screen.findByRole('link', { name: 'Tambah reseller' }))
  await user.type(await screen.findByLabelText('Nama reseller'), 'Bu Dewi')
  await user.type(screen.getByLabelText('Wilayah'), 'Contoh Timur')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Bu Dewi · Contoh Timur')).toBeVisible()
  expect(user.history.location.pathname).toBe('/orders/new')
  expect(server.sent('/rest/v1/resellers').length).toBeGreaterThan(0)
})
