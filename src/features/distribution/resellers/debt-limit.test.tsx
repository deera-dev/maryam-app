import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openOrders } from '../../../../tests/fake-orders'

it('keeps an order here until an admin allows it', async () => {
  const { user } = openOrders('/orders/order', 'admin', { debtLimit: 500_000 })
  expect(
    await screen.findByText(/utangnya jadi Rp 700\.000\. Batasnya Rp 500\.000/),
  ).toBeVisible()
  expect(screen.getByRole('button', { name: 'Kirim' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Izinkan kirim' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Kirim' })).toBeEnabled())
  expect(screen.getByText(/^Diizinkan lewat batas utang oleh Rina/)).toBeVisible()
})

it('tells distribution whom to ask', async () => {
  openOrders('/orders/order', 'distribution', { debtLimit: 500_000 })
  expect(await screen.findByText(/^Minta izin owner atau admin/)).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Izinkan kirim' })).not.toBeInTheDocument()
})

it('sets and takes away the limit of a reseller', async () => {
  const { server, user } = openOrders('/resellers/dewi', 'admin', { credit: 20_000 })
  expect(await screen.findByText('Tanpa batas')).toBeVisible()
  expect(screen.getByText('Rp 20.000')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Atur batas utang' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Atur batas utang' }))
  await user.type(sheet.getByLabelText('Batas utang'), '1000000')
  await user.click(sheet.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Rp 1.000.000')).toBeVisible()
  expect(server.lastBody('set_reseller_debt_limit')).toEqual({
    reseller_id: 'dewi',
    debt_limit: 1_000_000,
  })
  await user.click(screen.getByRole('button', { name: 'Atur batas utang' }))
  const again = within(await screen.findByRole('dialog', { name: 'Atur batas utang' }))
  await user.clear(again.getByLabelText('Batas utang'))
  await user.click(again.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Tanpa batas')).toBeVisible()
  expect(server.lastBody('set_reseller_debt_limit')).toEqual({ reseller_id: 'dewi' })
})

it('shows the debt to distribution, without changing the limit', async () => {
  openOrders('/resellers/dewi', 'distribution', { debtLimit: 900_000 })
  expect(await screen.findByText('Rp 900.000')).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Atur batas utang' }),
  ).not.toBeInTheDocument()
})

it('warns while an order is written down', async () => {
  openOrders('/orders/new?reseller=dewi', 'distribution', { debtLimit: 600_000 })
  expect(await screen.findByText(/Pesanan ini perlu izin owner atau admin/)).toBeVisible()
})
