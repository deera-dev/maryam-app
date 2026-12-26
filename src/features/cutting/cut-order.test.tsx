import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openWorkOrders } from '../../../tests/fake-work-orders'

it('records the cut of an order without asking again what it says', async () => {
  const { server, user } = openWorkOrders('/cutting/orders/first')
  await user.click(await screen.findByRole('link', { name: 'Isi hasil potong' }))
  const wolfis = within(await screen.findByRole('group', { name: 'Wolfis' }))
  expect(await screen.findByRole('group', { name: 'Puring' })).toBeVisible()
  expect(screen.queryByLabelText('Tukang potong')).not.toBeInTheDocument()
  await user.type(await wolfis.findByLabelText('1 · Hitam'), '14')
  const results = within(await screen.findByRole('region', { name: 'Hasil potong' }))
  await user.type(await results.findByLabelText('Midi'), '7')
  expect(results.queryByLabelText('Jumbo')).not.toBeInTheDocument()
  await user.click(results.getByRole('button', { name: 'Ukuran lain' }))
  await user.type(results.getByLabelText('Jumbo'), '3')
  expect(screen.queryByLabelText('Singkatan (boleh kosong)')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_cutting')).toMatchObject({
      work_order_id: 'first',
      cutter_id: 'wawan',
      main_fabric_id: 'wolfis',
      usages: [{ colorway_id: 'wolfis-1', unit: 'yard', quantity: 14 }],
      results: [
        { colorway_id: 'wolfis-1', size_id: 'midi', quantity: 7 },
        { colorway_id: 'wolfis-1', size_id: 'jumbo', quantity: 3 },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toMatch(/^\/products\//))
})

it('offers the orders to someone who starts from the empty form', async () => {
  const { user } = openWorkOrders('/cutting')
  await user.click(await screen.findByRole('link', { name: 'Ambil dari kartu WO' }))
  expect(await screen.findByRole('heading', { name: 'Kartu WO' })).toBeVisible()
})
