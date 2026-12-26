import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { namesShown } from '../../../../tests/fake-masters'
import { openOrders } from '../../../../tests/fake-orders'
import { showCards } from '../../../../tests/show-cards'

beforeEach(showCards)

it('finds resellers by region and by what they still owe', async () => {
  const { server, user } = openOrders('/resellers', 'finance')
  expect(await namesShown('Reseller')).toEqual([
    'Bu DewiContoh Timur · 0812000 · Kurang Rp 250.000',
  ])
  expect(screen.queryByRole('link', { name: 'Tambah reseller' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: /^Filter/ }))
  await user.click(await screen.findByText('Contoh Barat'))
  await user.click(screen.getByText('Masih ada yang belum dibayar'))
  await waitFor(() =>
    expect(server.lastBody('list_resellers')).toMatchObject({
      only_regions: ['Contoh Barat'],
      only_unpaid: true,
    }),
  )
})

it('adds a reseller', async () => {
  const { server, user } = openOrders('/resellers/new', 'distribution')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findAllByText('Isi dulu bagian ini.')).toHaveLength(2)
  await user.type(screen.getByLabelText('Nama reseller'), 'Bu Contoh')
  await user.type(screen.getByLabelText('Wilayah'), 'Contoh Barat')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_reseller')).toMatchObject({
      name: 'Bu Contoh',
      region: 'Contoh Barat',
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/resellers'))
})

it('shows the orders of a reseller and starts a new one', async () => {
  const { server, user } = openOrders('/resellers/dewi', 'distribution')
  const orders = within(await screen.findByRole('list', { name: 'Pesanan' }))
  expect(orders.getByRole('link', { name: /PS-2612-0001/ })).toBeVisible()
  expect(server.lastBody('list_sales_orders')).toMatchObject({ only_reseller_id: 'dewi' })
  await user.click(screen.getByRole('link', { name: 'Pesanan baru' }))
  expect(await screen.findByText('Bu Dewi · Contoh Timur')).toBeVisible()
})

it('archives a reseller', async () => {
  const { server, user } = openOrders('/resellers/dewi')
  await user.click(await screen.findByRole('tab', { name: 'Isi' }))
  await user.click(await screen.findByRole('button', { name: 'Arsipkan' }))
  await waitFor(() =>
    expect(server.lastBody('set_reseller_archived')).toEqual({
      reseller_id: 'dewi',
      archived: true,
    }),
  )
})
