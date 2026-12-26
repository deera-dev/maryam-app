import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { namesShown } from '../../../../tests/fake-masters'
import { openOrders } from '../../../../tests/fake-orders'
import { showCards } from '../../../../tests/show-cards'
import { tableShown } from '../../../../tests/table-shown'

beforeEach(showCards)

it('takes an order from new to received', async () => {
  const { server, user } = openOrders('/orders', 'distribution')
  expect(await namesShown('Pesanan')).toEqual([expect.stringContaining('PS-2612-0001')])
  await user.click(screen.getByRole('link', { name: /PS-2612-0001/ }))
  const goods = await tableShown('Barang')
  expect(goods.headings).toEqual([
    'Kode model',
    'Banyaknya',
    'Warna',
    'Ukuran',
    'Jumlah (Rp)',
  ])
  expect(goods.rows.map(({ cells }) => cells.slice(1))).toEqual([
    ['2 seri tanpa 3 · Hijau', 'Midi', '400.000'],
    ['1 · Hitam', 'Midi', '200.000'],
  ])
  await user.click(screen.getByRole('button', { name: 'Sudah dikemas' }))
  await user.click(await screen.findByRole('button', { name: 'Balikin ke Baru' }))
  await user.click(await screen.findByRole('button', { name: 'Sudah dikemas' }))
  await screen.findByRole('button', { name: 'Balikin ke Baru' })

  await user.click(screen.getByRole('button', { name: 'Kirim' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Kirim' }))
  expect(sheet.getByText(/Stok di Gudang barang jadi langsung berkurang/)).toBeVisible()
  await user.type(sheet.getByLabelText('Kurir'), 'Kurir Contoh')
  await user.type(sheet.getByLabelText('Nomor resi'), 'RESI-1')
  await user.click(sheet.getByRole('button', { name: 'Kirim' }))
  expect(await screen.findByText('Kurir Contoh · RESI-1')).toBeVisible()
  expect(server.lastBody('send_sales_order')).toEqual({
    sales_order_id: 'order',
    courier: 'Kurir Contoh',
    tracking_number: 'RESI-1',
  })
  expect(screen.getByRole('link', { name: 'Cetak surat jalan' })).toHaveAttribute(
    'href',
    '/print/orders/order',
  )
  await user.click(screen.getByRole('button', { name: 'Sudah diterima' }))
  expect(await screen.findByRole('button', { name: 'Balikin ke Dikirim' })).toBeVisible()
  expect(screen.getByText(/^Diterima Rina/)).toBeVisible()
})

it('says what is missing before an order can be sent', async () => {
  openOrders('/orders/order', 'distribution', { inStock: 1 })
  const { headings, rows } = await tableShown('Stoknya kurang')
  expect(headings).toEqual(['Kode model', 'Warna', 'Ukuran', 'Dipesan', 'Ada di stok'])
  expect(rows).toHaveLength(1)
  expect(rows[0]?.cells).toEqual(['1 · Hitam', 'Midi', '3', '1'])
  expect(screen.getByRole('button', { name: 'Kirim' })).toBeDisabled()
})

it('takes a sent order back with a reason', async () => {
  const { server, user } = openOrders('/orders/order', 'distribution', { status: 'sent' })
  await user.click(await screen.findByRole('button', { name: 'Batalkan kirim' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan kirim' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Salah alamat')
  await user.click(sheet.getByRole('button', { name: 'Batalkan kirim' }))
  expect(await screen.findByRole('button', { name: 'Balikin ke Baru' })).toBeVisible()
  expect(server.lastBody('step_back_sales_order')).toEqual({
    sales_order_id: 'order',
    reason: 'Salah alamat',
  })
})

it('voids an order with a reason', async () => {
  const { server, user } = openOrders('/orders/order', 'admin', { paid: 570_000 })
  await user.click(await screen.findByRole('button', { name: 'Batalkan pesanan' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan pesanan' }))
  await user.type(sheet.getByLabelText('Alasan'), 'Tidak jadi')
  await user.click(sheet.getByRole('button', { name: 'Batalkan pesanan' }))
  expect(await screen.findByText(/Alasan: Tidak jadi/)).toBeVisible()
  expect(server.lastBody('void_sales_order')).toMatchObject({ reason: 'Tidak jadi' })
  expect(screen.queryByRole('heading', { name: 'Pembayaran' })).not.toBeInTheDocument()
})

it('records a payment in parts, and takes one back', async () => {
  const { server, user } = openOrders('/orders/order', 'finance', { paid: 300_000 })
  expect(await screen.findByText('Bayar sebagian')).toBeVisible()
  expect(screen.getByText('Kurang Rp 270.000')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Kirim' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Catat pembayaran' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Catat pembayaran' }))
  await sheet.findByRole('option', { name: 'Laci depan' })
  const amount = sheet.getByLabelText('Jumlah uang')
  await user.clear(amount)
  await user.type(amount, '300000')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await sheet.findByText(/paling banyak sisa/)).toBeVisible()
  await user.clear(amount)
  await user.type(amount, '270000')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Lunas')).toBeVisible()
  expect(server.lastBody('record_order_payment')).toMatchObject({
    sales_order_id: 'order',
    cash_account_id: 'drawer',
    amount: 270_000,
  })

  const payments = within(screen.getByRole('list', { name: 'Pembayaran' }))
  const [first] = payments.getAllByRole('button', { name: 'Batalkan pembayaran' })
  if (first) await user.click(first)
  const voiding = within(
    await screen.findByRole('dialog', { name: 'Batalkan pembayaran' }),
  )
  await user.type(voiding.getByLabelText('Alasan'), 'Salah catat')
  await user.click(voiding.getByRole('button', { name: 'Batalkan pembayaran' }))
  await waitFor(() =>
    expect(server.lastBody('void_order_payment')).toEqual({
      payment_id: 'first-payment',
      reason: 'Salah catat',
    }),
  )
  expect(await screen.findByText('Kurang Rp 300.000')).toBeVisible()
})

it('prints the delivery note of a sent order, without prices', async () => {
  const print = vi.spyOn(window, 'print').mockImplementation(() => undefined)
  const { user } = openOrders('/print/orders/order', 'distribution', { status: 'sent' })
  const sheet = within(await screen.findByRole('article', { name: 'SJ-2612-0009' }))
  expect(sheet.getByText('Bu Dewi')).toBeVisible()
  expect(sheet.getByText('Contoh Timur')).toBeVisible()
  expect(sheet.getByText('Jalan Contoh 1')).toBeVisible()
  expect(sheet.getByText('W-002-WLF · 27')).toBeVisible()
  expect(sheet.getByText('Nomor pesanan: PS-2612-0001')).toBeVisible()
  expect(sheet.queryByText(/Rp/)).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Cetak' }))
  expect(print).toHaveBeenCalled()
})

it('has no delivery note before an order is sent', async () => {
  openOrders('/print/orders/order')
  expect(await screen.findByText(/Surat jalannya ada setelah/)).toBeVisible()
})

it('keeps orders from cashiers', async () => {
  openOrders('/orders/order', 'cashier')
  expect(await screen.findByText(/Belum ada izin/)).toBeVisible()
})

it('tells the history of an order', async () => {
  const { server, user } = openOrders('/orders/order')
  const change = {
    hidden_columns: [],
    names: { black: 'W-002-WLF 1 · Hitam Midi' },
    staff_name: 'Rina',
    occurred_at: '2026-12-25T07:20:00Z',
    reason: null,
    permission_granted_by: null,
  }
  server.state.answers['POST /rest/v1/rpc/list_record_history'] = () => [
    [
      {
        ...change,
        id: 1,
        source_table: 'sales_order_items',
        action: 'create',
        before_data: null,
        after_data: {
          product_item_id: 'black',
          unit: 'color_set',
          quantity: 2,
          price: 100_000,
        },
      },
      {
        ...change,
        id: 2,
        source_table: 'sales_orders',
        action: 'update',
        before_data: { kind: 'regional', discount: 0, ordered_on: '2026-12-24' },
        after_data: { kind: 'online', discount: 5000, ordered_on: '2026-12-25' },
      },
      {
        ...change,
        id: 3,
        source_table: 'sales_order_payments',
        action: 'create',
        before_data: null,
        after_data: { amount: 9000, paid_on: '2026-12-25' },
      },
    ],
  ]
  await user.click(await screen.findByRole('tab', { name: 'Riwayat' }))
  expect(await screen.findByText('Dijual: Per seri')).toBeVisible()
  expect(screen.getByText(/Reseller.*Online/)).toBeVisible()
  expect(screen.getByText('Jumlah uang: Rp 9.000')).toBeVisible()
})
