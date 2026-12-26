import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, it } from 'vitest'
import { today } from '@/shared/format'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'
import { showCards } from '../../../tests/show-cards'

beforeEach(showCards)

const supply = (id: string, name: string, unit: string) => ({
  id,
  name,
  unit,
  code: null,
  minimum_quantity: null,
  supply_type_id: 'thread',
  remaining: 12.5,
  level: 'enough',
  archived_at: null as string | null,
})
const model = {
  id: 'first',
  code: 'W-002-WLF',
  period_label: null,
  main_fabric_name: 'MJF 256 Wolfis',
  cut_on: '2026-12-20',
}

function open(path: string) {
  const rows = [supply('white', 'Benang putih', 'roll'), supply('label', 'Label', 'pack')]
  const server = fakeMasters('supplies', rows)
  Object.assign(server.state.answers, {
    'GET /rest/v1/supplies': (_body: never, query: URLSearchParams) => [
      rows.filter(({ id }) => query.get('id') === `eq.${id}`),
    ],
    'GET /rest/v1/product_models': () => [[model]],
    'POST /rest/v1/rpc/get_supply_stock': () => [[{ remaining: 12.5, level: 'enough' }]],
    'POST /rest/v1/rpc/list_product_models': () => [[model]],
    'POST /rest/v1/rpc/list_supply_purchases': () => [[]],
    'POST /rest/v1/rpc/record_supply_usages': () => [null, 204],
    'POST /rest/v1/rpc/get_product_model': () => [[]],
    'POST /rest/v1/rpc/get_product_costs': () => [[]],
    'POST /rest/v1/rpc/list_supply_usages': () => [
      [
        {
          id: 'usage',
          product_model_id: 'first',
          model_code: 'W-002-WLF',
          unit: 'roll',
          quantity: 4,
          used_on: '2026-12-21',
          sources: [],
        },
      ],
    ],
  })
  return { server, user: openApp(path) }
}

type User = ReturnType<typeof openApp>

async function pickSupply(user: User, name: string, label = 'Alat yang dipakai') {
  await user.click(await screen.findByRole('button', { name: label }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih alat' }))
  await user.click(await sheet.findByRole('button', { name: new RegExp(name) }))
  await user.click(sheet.getByRole('button', { name: /^Selesai/ }))
  return screen.findByLabelText(name)
}

it('records several supplies for one model', async () => {
  const { server, user } = open('/supplies/use')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(
    await screen.findByText('Pilih alatnya, lalu isi jumlahnya.'),
  ).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Kode model' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih kode model' }))
  await user.click(await sheet.findByRole('button', { name: /W-002-WLF/ }))

  const thread = await pickSupply(user, 'Benang putih')
  expect(thread).toHaveAccessibleDescription('Sisa 12,5 roll')
  await user.type(thread, '13')
  expect(thread).toHaveAccessibleDescription(
    'Sisanya tinggal 12,5 roll. Kurangi jumlahnya.',
  )
  await user.clear(thread)
  await user.type(thread, '4,5')
  await user.type(await pickSupply(user, 'Label', 'Tambah alat lain'), '2')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_supply_usages')).toMatchObject({
      product_model_id: 'first',
      used_on: today(),
      usages: [
        { supply_id: 'white', quantity: 4.5 },
        { supply_id: 'label', quantity: 2 },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/products/first'))
})

it('starts with the model it was opened from, and lets a supply go', async () => {
  const { user } = open('/supplies/use?model=first')
  expect(await screen.findByText('W-002-WLF')).toBeVisible()
  await pickSupply(user, 'Label')
  await user.click(screen.getByRole('button', { name: 'Keluarkan Label' }))
  expect(screen.queryByLabelText('Label')).not.toBeInTheDocument()
})

it('shows which models a supply went to', async () => {
  const { user } = open('/supplies/white')
  await user.click(await screen.findByRole('tab', { name: 'Pakai' }))
  expect(await namesShown('Pemakaian alat')).toEqual(['W-002-WLF4 roll · 21 Des 2026'])
})
