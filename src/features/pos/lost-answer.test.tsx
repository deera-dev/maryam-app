import { screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { openSales } from '../../../tests/fake-sales'

const path = '/rest/v1/rpc/record_sale'
const longer = { timeout: 4000 }
const saved = {
  code: '23505',
  message: 'duplicate key value violates unique constraint "sales_pkey"',
}

async function payWithLostAnswer() {
  const { server, user } = openSales('/sales/new')
  const add = async () => {
    const goods = within(await screen.findByRole('list', { name: 'Pilih barang' }))
    const [midi] = goods.getAllByRole('button', { name: /^Midi/ })
    if (midi) await user.click(midi)
  }
  const pay = () => user.click(screen.getByRole('button', { name: 'Bayar' }))
  let attempts = 0
  server.state.answers[`POST ${path}`] = () => {
    attempts += 1
    if (attempts > 1) return [saved, 409]
    server.drafts.kept.splice(0)
    throw new TypeError('Failed to fetch')
  }
  await add()
  await user.click(screen.getByRole('button', { name: 'Keranjang' }))
  await pay()
  expect(await screen.findByText(/^Internet putus\. Sambungkan/)).toBeVisible()
  return { server, user, add, pay }
}

it('goes on to the next buyer when the sale was kept but its answer got lost', async () => {
  const { pay } = await payWithLostAnswer()
  await pay()
  expect(await screen.findByText(/^ST-2612-0001 tersimpan/, {}, longer)).toBeVisible()
})

it('starts an empty cart with its own number when the kept cart is changed', async () => {
  const { server, user, add, pay } = await payWithLostAnswer()
  await user.click(screen.getByText('Transfer'))
  expect(await screen.findByText(/^Draf ini sudah disimpan/, {}, longer)).toBeVisible()
  expect(await screen.findByText('Belum ada barang yang dipilih.')).toBeVisible()
  await add()
  await pay()
  await vi.waitFor(() => expect(server.sent(path)).toHaveLength(2), longer)
  const [first, next] = server.sent(path).map(({ body }) => body as { sale_id: string })
  expect(next?.sale_id).not.toBe(first?.sale_id)
})
