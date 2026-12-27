import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openSales } from '../../../tests/fake-sales'

const saved = {
  code: '23505',
  message: 'duplicate key value violates unique constraint "sales_pkey"',
}

async function payWithLostAnswer() {
  const { server, user } = openSales('/sales/new')
  const goods = within(await screen.findByRole('list', { name: 'Pilih barang' }))
  const add = async () => {
    const [midi] = goods.getAllByRole('button', { name: /^Midi/ })
    if (midi) await user.click(midi)
  }
  const pay = () => user.click(screen.getByRole('button', { name: 'Bayar' }))
  let attempts = 0
  server.state.answers['POST /rest/v1/rpc/record_sale'] = () => {
    attempts += 1
    if (attempts > 1) return [saved, 409]
    server.drafts.kept.splice(0)
    throw new TypeError('Failed to fetch')
  }
  await add()
  await user.click(screen.getByRole('button', { name: 'Keranjang' }))
  await pay()
  expect(await screen.findByText(/^Internet putus\. Sambungkan/)).toBeVisible()
  return { user, pay }
}

it('goes on to the next buyer when the sale was kept but its answer got lost', async () => {
  const { pay } = await payWithLostAnswer()
  await pay()
  expect(await screen.findByText(/^ST-2612-0001 tersimpan/, {}, { timeout: 4000 })).toBeVisible()
})

it('says that it was kept already when the cart changed in between', async () => {
  const { user, pay } = await payWithLostAnswer()
  await user.type(screen.getByLabelText(/^Uang diterima/), '900000')
  await pay()
  expect(await screen.findByText(/^Data ini sudah tersimpan\./)).toBeVisible()
})
