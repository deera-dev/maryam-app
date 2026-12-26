import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { openSales } from '../../../tests/fake-sales'

const goods = () => screen.findByRole('list', { name: 'Pilih barang' })
const picked = () => screen.findByRole('list', { name: 'Barang yang dipilih' })
const press = (user: UserEvent, name: string | RegExp) =>
  user.click(screen.getByRole('button', { name }))

async function addSet(user: UserEvent) {
  const [midi] = within(await goods()).getAllByRole('button', { name: /^Midi/ })
  if (midi) await user.click(midi)
}

it('adds a set per press, takes one back, and opens the sheet at the last one', async () => {
  const { user } = openSales('/sales/new', { stock: 3 })
  await addSet(user)
  await addSet(user)
  const chip = () =>
    within(screen.getByRole('list', { name: 'Pilih barang' })).getAllByRole('button', {
      name: /^Midi/,
    })[0]
  expect(chip()).toHaveTextContent('2 seri di keranjang')
  expect(within(await picked()).getByText(/2 seri, 4 pcs/)).toBeVisible()
  await user.click(await screen.findByRole('button', { name: 'Batalkan' }))
  expect(chip()).toHaveTextContent('1 seri di keranjang')
  await addSet(user)
  await addSet(user)
  expect(within(await picked()).getByText(/3 seri, 6 pcs/)).toBeVisible()
  await addSet(user)
  expect(await screen.findByRole('dialog', { name: 'W-002-WLF' })).toBeVisible()
  expect(screen.getByRole('textbox', { name: /^Jumlah seri/ })).toHaveValue('3')
})

it('is ready for the next buyer, with the change still to read', async () => {
  const { server, user } = openSales('/sales/new')
  await addSet(user)
  await press(user, 'Keranjang')
  await user.type(screen.getByLabelText('Uang diterima'), '600000')
  await press(user, 'Bayar')
  const last = within(await screen.findByRole('region', { name: 'Penjualan terakhir' }))
  expect(last.getByRole('status')).toHaveTextContent(/Kembalian Rp.100\.000/)
  expect(await last.findByRole('article', { name: 'Struk ST-2612-0001' })).toBeVisible()
  expect(last.getByText(/^ST-2612-0001 tersimpan/)).toBeVisible()
  expect(user.history.location.pathname).toBe('/sales/new')
  expect(user.history.location.state.overlay).toBeUndefined()

  const first = server.lastBody('record_sale') as { sale_id: string }
  await addSet(user)
  expect(screen.queryByRole('region', { name: 'Penjualan terakhir' })).toBeNull()
  await press(user, 'Keranjang')
  expect(screen.getByLabelText('Uang diterima')).toHaveValue('')
  await press(user, 'Bayar')
  await screen.findByRole('region', { name: 'Penjualan terakhir' })
  expect(server.lastBody('record_sale')).not.toMatchObject({ sale_id: first.sale_id })
})

it('puts the last sale away before anything is picked', async () => {
  const { user } = openSales('/sales/new')
  await addSet(user)
  await press(user, 'Bayar')
  await user.click(await screen.findByRole('button', { name: 'Pembeli berikutnya' }))
  expect(screen.queryByRole('region', { name: 'Penjualan terakhir' })).toBeNull()
  expect(await goods()).toBeVisible()
})

it('leaves the address of a continued draft after paying', async () => {
  const { user } = openSales('/sales/new?draft=known')
  await addSet(user)
  await press(user, 'Bayar')
  await screen.findByRole('region', { name: 'Penjualan terakhir' })
  expect(user.history.location.search).toBe('')
})
