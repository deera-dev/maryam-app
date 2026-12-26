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

const last = (field: string) =>
  `maryam-last:rina:20000000-0000-4000-8000-000000000001:delivery-${field}`

it('sends everything the warehouse has of the picked codes', async () => {
  localStorage.setItem(last('from'), 'store')
  localStorage.setItem(last('to'), 'store')
  const { server } = openDeliveries('/deliveries/new?models=first', 'distribution')
  expect(await screen.findByLabelText('Dari')).toHaveValue('warehouse')
  expect(screen.getByLabelText('Ke')).toHaveValue('store')
  expect(await screen.findByText('8 pcs')).toBeVisible()
  expect(server.lastBody('list_model_items')).toEqual({
    product_model_id: 'first',
    location_id: 'warehouse',
  })
})

it('keeps a draft as it was and adds the picked codes only when asked', async () => {
  const { server, user } = openDeliveries('/deliveries/new?models=first', 'distribution')
  server.drafts.kept.push({
    id: 'draft',
    form_name: 'delivery_note',
    record_id: null,
    content: {
      from_location_id: 'warehouse',
      to_location_id: 'store',
      pieces: '{"old":{"old-midi":"3"}}',
      note: '',
    },
    original: { from_location_id: '', to_location_id: '', pieces: '{}', note: '' },
    updated_at: '2026-12-25T07:20:00Z',
    last_edited_by_name: 'Rina',
    editing_by_name: null,
    editing_key: null,
  })
  expect(await screen.findByText(/^Draf dari/)).toBeVisible()
  expect(screen.getByText('3 pcs')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Tambahkan 1 kode yang dipilih' }))
  expect(await screen.findByText('11 pcs')).toBeVisible()
})
