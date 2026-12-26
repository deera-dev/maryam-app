import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openOrders } from '../../../../tests/fake-orders'

it('takes goods of a paid order back, and the money with them', async () => {
  const { server, user } = openOrders('/orders/order', 'distribution', {
    status: 'received',
    paid: 570_000,
  })
  await user.click(await screen.findByRole('link', { name: 'Retur barang' }))
  expect(await screen.findByLabelText('Masuk ke stok')).toHaveValue('warehouse')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi jumlah barang yang kembali.')).toBeVisible()
  const sets = within(screen.getByRole('group', { name: 'W-002-WLF Midi, Per seri' }))
  await user.click(sets.getByRole('button', { name: 'Tambah 2 · Putih' }))
  expect(await screen.findByText('Pembeli jadi lebih bayar Rp 91.667.')).toBeVisible()
  expect(screen.getByLabelText('Uangnya keluar dari')).toHaveValue('drawer')
  await user.type(screen.getByLabelText('Alasan'), 'Sobek')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByRole('heading', { name: 'Bu Dewi' })).toBeVisible()
  expect(server.lastBody('record_order_return')).toMatchObject({
    sales_order_id: 'order',
    location_id: 'warehouse',
    items: [{ sales_order_item_id: 'set-white', quantity: 1 }],
    reason: 'Sobek',
    refund_from: 'drawer',
  })
})

it('may keep the money for another order', async () => {
  const { server, user } = openOrders('/orders/order/return', 'admin', {
    status: 'sent',
    paid: 570_000,
  })
  await user.click(await screen.findByRole('button', { name: 'Semuanya kembali' }))
  await user.click(await screen.findByLabelText('Simpan dulu'))
  expect(screen.getByText(/dipakai di pesanan lain reseller ini/)).toBeVisible()
  await user.type(screen.getByLabelText('Alasan'), 'Salah kirim')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await screen.findByRole('heading', { name: 'Bu Dewi' })
  expect(server.lastBody('record_order_return')).not.toHaveProperty('refund_from')
})

it('asks nothing about money when nothing was paid', async () => {
  const { user } = openOrders('/orders/order/return', 'admin', { status: 'sent' })
  await user.click(await screen.findByRole('button', { name: 'Semuanya kembali' }))
  expect(await screen.findByText('Rp 550.002')).toBeVisible()
  expect(screen.queryByText('Uang lebihnya')).not.toBeInTheDocument()
})

it('has nothing to return before the order left', async () => {
  openOrders('/orders/order/return')
  expect(await screen.findByText(/Tidak ada barang yang bisa diretur/)).toBeVisible()
})

it('shows returns on the order, and gives back what was paid too much', async () => {
  const { server, user } = openOrders('/orders/order', 'finance', {
    status: 'received',
    paid: 570_000,
    returned: 1,
  })
  const returns = within(await screen.findByRole('list', { name: 'Retur' }))
  expect(
    returns.getByRole('link', { name: /RP-2612-0001 · Rp 91\.667/ }),
  ).toHaveAttribute('href', '/orders/returns/return')
  expect(screen.getByText('Retur 1 pcs')).toBeVisible()
  expect(screen.getByText('Lebih bayar Rp 91.667')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Kembalikan uang' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Kembalikan uang' }))
  await sheet.findByRole('option', { name: 'Laci depan' })
  expect(sheet.queryByLabelText('Jumlah uang')).not.toBeInTheDocument()
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText(/^Uang kembali · /)).toBeVisible()
  expect(server.lastBody('record_order_refund')).toMatchObject({
    sales_order_id: 'order',
    cash_account_id: 'drawer',
  })
  expect(screen.getByRole('button', { name: 'Batalkan uang kembali' })).toBeVisible()
})

it('pays an order with what the reseller paid too much before', async () => {
  const { user } = openOrders('/orders/order', 'finance', { credit: 90_000 })
  await user.click(
    await screen.findByRole('button', { name: 'Pakai lebih bayar Rp 90.000' }),
  )
  expect(await screen.findByText(/^Dari lebih bayar PS-2612-0007 · /)).toBeVisible()
  expect(screen.getByText('Kurang Rp 480.000')).toBeVisible()
})
