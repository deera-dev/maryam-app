import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { openDeliveries } from '../../../tests/fake-deliveries'

const path = '/deliveries/new?batch=batch'
const line = (id: string, received_quantity: number | null, model = 'first') => ({
  product_item_id: id,
  received_quantity,
  product_items: { product_model_id: model, product_models: { code: model } },
})

function openBatch(
  lines: ReturnType<typeof line>[],
  role: Parameters<typeof openDeliveries>[1] = 'distribution',
) {
  const opened = openDeliveries(path, role)
  opened.server.state.answers['GET /rest/v1/finishing_batches'] = () => [
    [{ location_id: 'warehouse', finishing_batch_items: lines }],
  ]
  return opened
}

it('fills in what a batch brought, never more than the stock', async () => {
  localStorage.setItem(
    'maryam-last:rina:20000000-0000-4000-8000-000000000001:delivery-to',
    'store',
  )
  const { server, user } = openBatch([
    line('black-midi', 4),
    line('white-midi', 5),
    line('gone', 6, 'old'),
  ])
  const code = await screen.findByRole('button', { name: /^W-002-WLF/ })
  expect(code).toHaveAttribute('aria-expanded', 'false')
  expect(screen.getByLabelText('Dari')).toHaveValue('warehouse')
  expect(screen.getByLabelText('Ke')).toHaveValue('store')
  expect(screen.queryByRole('region', { name: 'W-124-WLF' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('send_goods')).toMatchObject({
      from_location_id: 'warehouse',
      to_location_id: 'store',
      pieces: [
        { product_item_id: 'black-midi', quantity: 4 },
        { product_item_id: 'white-midi', quantity: 3 },
      ],
    }),
  )
})

it('keeps its own draft, apart from another delivery', async () => {
  const { server, user } = openBatch([line('black-midi', 4)])
  server.drafts.kept.push({
    id: 'other',
    form_name: 'delivery_note',
    record_id: null,
    content: { note: 'Kiriman lain' },
    original: null,
    updated_at: '2026-12-22T07:20:00Z',
    last_edited_by_name: 'Rina',
    editing_by_name: null,
    editing_key: null,
  })
  await user.type(await screen.findByLabelText(/^Catatan/), 'Titip')
  expect(screen.queryByText(/^Draf dari/)).not.toBeInTheDocument()
  await waitFor(() => expect(server.drafts.kept).toHaveLength(2), { timeout: 3000 })
  expect(server.drafts.kept[0]).toMatchObject({ content: { note: 'Kiriman lain' } })
  expect(server.drafts.kept[1]).toMatchObject({
    record_id: 'batch',
    content: { note: 'Titip' },
  })
})

it('says so when nothing of the batch is left', async () => {
  openBatch([line('gone', 4)])
  expect(await screen.findByText(/sudah tidak ada di stok/)).toBeVisible()
  expect(screen.getByLabelText('Dari')).toHaveValue('warehouse')
})

it('starts empty for someone who does not keep that place', async () => {
  openBatch([line('black-midi', 4)], 'cashier')
  expect(await screen.findByLabelText('Dari')).toHaveValue('store')
  expect(screen.getByRole('button', { name: 'Kode model' })).toBeVisible()
})

it('warns on a closed code when the origin has less', async () => {
  const { user } = openBatch([line('black-midi', 4)])
  const code = await screen.findByRole('button', { name: /^W-002-WLF/ })
  await user.click(code)
  const black = within(await screen.findByRole('group', { name: '1 · Hitam' }))
  await user.clear(black.getByLabelText('Midi'))
  await user.type(black.getByLabelText('Midi'), '9')
  await user.click(code)
  expect(code).toHaveTextContent('Ada yang melebihi stok')
})
