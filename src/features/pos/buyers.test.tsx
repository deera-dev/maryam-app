import { screen, waitFor, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { expect, it } from 'vitest'
import { openSales } from '../../../tests/fake-sales'

const press = (user: UserEvent, name: string | RegExp) =>
  user.click(screen.getByRole('button', { name }))

async function addSet(user: UserEvent) {
  const goods = within(await screen.findByRole('list', { name: 'Pilih barang' }))
  const [midi] = goods.getAllByRole('button', { name: /^Midi/ })
  if (midi) await user.click(midi)
  const sheet = within(await screen.findByRole('dialog'))
  await user.click(sheet.getByRole('button', { name: 'Masukkan' }))
}

const buyer = () => screen.findByLabelText('Nama atau nomor HP pembeli, boleh kosong')

it('picks a known buyer without showing the whole number', async () => {
  const { server, user } = openSales('/sales/new')
  await addSet(user)
  await user.type(await buyer(), 'ani')
  await user.click(
    await screen.findByRole('button', { name: /^Bu Ani\s?nomornya berakhiran 111$/ }),
  )
  expect(screen.queryByLabelText('Nomor HP')).toBeNull()
  await press(user, 'Bayar')
  await waitFor(() =>
    expect(server.lastBody('record_sale')).toMatchObject({
      customer_id: 'ani',
      customer_name: 'Bu Ani',
    }),
  )
})

it('takes a new buyer by number first', async () => {
  const { server, user } = openSales('/sales/new')
  await addSet(user)
  await user.type(await buyer(), '0857 1234 5678')
  await user.click(
    await screen.findByRole('button', { name: 'Pembeli baru, nomor 0857 1234 5678' }),
  )
  expect(screen.getByLabelText('Nomor HP')).toHaveValue('0857 1234 5678')
  await user.type(screen.getByLabelText('Nama pembeli'), 'Citra')
  await press(user, 'Bayar')
  await waitFor(() =>
    expect(server.lastBody('record_sale')).toMatchObject({
      customer_name: 'Citra',
      customer_phone: '0857 1234 5678',
    }),
  )
})

it('reads a number typed in the name field as a number', async () => {
  const { server, user } = openSales('/sales/new')
  await addSet(user)
  await user.type(await buyer(), '0812 0000 1111')
  await press(user, 'Bayar')
  await waitFor(() =>
    expect(server.lastBody('record_sale')).toMatchObject({
      customer_name: '',
      customer_phone: '0812 0000 1111',
    }),
  )
})

it('lets go of a picked buyer', async () => {
  const { user } = openSales('/sales/new')
  await user.type(await buyer(), 'ani')
  await user.click(await screen.findByRole('button', { name: /Bu Ani/ }))
  await press(user, 'Ganti')
  expect(await buyer()).toHaveValue('')
})
