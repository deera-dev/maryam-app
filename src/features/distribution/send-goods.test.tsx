import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openDeliveries } from '../../../tests/fake-deliveries'

it('starts from the last route and fills every picked code at once', async () => {
  localStorage.setItem(
    'maryam-last:rina:20000000-0000-4000-8000-000000000001:delivery-from',
    'warehouse',
  )
  localStorage.setItem(
    'maryam-last:rina:20000000-0000-4000-8000-000000000001:delivery-to',
    'store',
  )
  const { server, user } = openDeliveries('/deliveries/new', 'distribution')
  const model = (id: string) => ({
    id,
    code: id,
    period_label: null,
    main_fabric_name: 'Wolfis',
    quantity: 8,
  })
  server.state.answers['POST /rest/v1/rpc/list_stock_models'] = () => [
    [model('first'), model('second')],
  ]
  const items = server.state.answers['POST /rest/v1/rpc/list_model_items']
  server.state.answers['POST /rest/v1/rpc/list_model_items'] = (_, query) =>
    items?.({ product_model_id: 'first' } as never, query) ?? [[]]
  expect(await screen.findByLabelText('Dari')).toHaveValue('warehouse')
  expect(screen.getByLabelText('Ke')).toHaveValue('store')
  await user.click(screen.getByRole('button', { name: 'Kode model' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih kode model' }))
  await user.click(await sheet.findByRole('button', { name: /first/ }))
  await user.click(sheet.getByRole('button', { name: /second/ }))
  await user.click(sheet.getByRole('button', { name: 'Selesai, 2 dipilih' }))
  await user.click(screen.getByRole('button', { name: 'Isi semua kode dengan yang ada' }))
  expect(await screen.findByText('16 pcs')).toBeVisible()
})
