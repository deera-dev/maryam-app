import { fireEvent, screen, waitFor, within } from '@testing-library/react'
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

const codes = [
  { id: 'first', code: 'W-002-WLF', cut_on: '2026-12-20', pieces: 40 },
  { id: 'second', code: 'W-003-WLF', cut_on: '2026-12-19', pieces: 10 },
  { id: 'third', code: 'W-004-WLF', cut_on: '2026-12-18', pieces: 10 },
].map((code) => ({ ...code, has_supplies: code.id === 'third' }))

function open(path: string) {
  const rows = [
    supply('white', 'Benang putih', 'roll'),
    supply('button', 'Kancing', 'dozen'),
  ]
  const server = fakeMasters('supplies', rows)
  Object.assign(server.state.answers, {
    'GET /rest/v1/supplies': (_body: never, query: URLSearchParams) => [
      rows.filter(({ id }) => !query.has('id') || query.get('id') === `eq.${id}`),
    ],
    'GET /rest/v1/product_models': () => [[model]],
    'POST /rest/v1/rpc/get_supply_stock': () => [[{ remaining: 12.5, level: 'enough' }]],
    'POST /rest/v1/rpc/list_product_models': () => [[model]],
    'POST /rest/v1/rpc/list_supply_purchases': () => [[]],
    'POST /rest/v1/rpc/record_model_supplies': () => [null, 204],
    'POST /rest/v1/rpc/list_models_for_supplies': () => [codes],
    'POST /rest/v1/rpc/list_supplies_left': () => [
      [
        { id: 'white', remaining: 12.5 },
        { id: 'button', remaining: 100 },
      ],
    ],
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

const cell = (column: string, row: number) =>
  screen.findByLabelText(`${column}, baris ${row}`)

it('counts the total from what one piece takes, for several supplies of a model', async () => {
  const { server, user } = open('/supplies/use')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi alatnya, minimal satu.')).toBeVisible()

  await user.type(await cell('Kode model', 1), 'w002{Enter}')
  expect(await cell('Kode model', 1)).toHaveAccessibleDescription('20 Des 2026 · 40 pcs')
  await user.type(await cell('Alat', 1), 'kancing{Enter}')
  await user.type(await cell('Per baju', 1), '6')
  expect(await cell('Per baju', 1)).toHaveAccessibleDescription('pcs')
  expect(await cell('Jumlah', 1)).toHaveAttribute('placeholder', '20')
  expect(await cell('Jumlah', 1)).toHaveAccessibleDescription('lusin')

  expect(await cell('Kode model', 2)).toHaveValue('W-002-WLF')
  await user.type(await cell('Alat', 2), 'benang{Enter}')
  await user.type(await cell('Jumlah', 2), '13')
  expect(
    await screen.findByText('Sisanya tinggal 12,5 roll. Kurangi jumlahnya.'),
  ).toBeVisible()
  await user.clear(await cell('Jumlah', 2))
  await user.type(await cell('Jumlah', 2), '4,5')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_model_supplies')).toMatchObject({
      save_id: expect.any(String),
      used_on: today(),
      usages: [
        { product_model_id: 'first', supply_id: 'button', quantity: 20 },
        { product_model_id: 'first', supply_id: 'white', quantity: 4.5 },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/products/first'))
})

it('copies the supplies of one code to the others without any', async () => {
  const { server, user } = open('/supplies/use?model=first')
  expect(await cell('Kode model', 1)).toHaveValue('W-002-WLF')
  expect(screen.queryByRole('button', { name: 'Samakan ke kode lain' })).toBeNull()
  await user.type(await cell('Alat', 1), 'kancing{Enter}')
  await user.type(await cell('Per baju', 1), '3')
  await user.click(screen.getByRole('button', { name: 'Samakan ke kode lain' }))
  const sheet = within(await screen.findByRole('dialog'))
  expect(sheet.getAllByRole('checkbox')).toHaveLength(1)
  await user.click(sheet.getByRole('button', { name: 'Centang semua' }))
  await user.click(sheet.getByRole('button', { name: 'Salin ke 1 kode' }))
  expect(await screen.findByText('2 kode')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_model_supplies')).toMatchObject({
      usages: [
        { product_model_id: 'first', quantity: 10 },
        { product_model_id: 'second', quantity: 2.5 },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/products/costs'))
})

it('takes the list from Excel, and marks what is wrong', async () => {
  const { server, user } = open('/supplies/use')
  fireEvent.paste(await cell('Kode model', 1), {
    clipboardData: {
      getData: () =>
        'Kode\tAlat\tPer baju\nW-002-WLF\tKancing\t3\n\tKancing\t2\nX-1\tLabel\t1',
    },
  })
  expect(await screen.findByText(/^Alat ini sudah ada di atas/)).toBeVisible()
  expect(screen.getAllByText(/^Belum ada di daftar/)).toHaveLength(2)
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('2 baris perlu dibetulkan.')).toBeVisible()
  expect(server.lastBody('record_model_supplies')).toBeUndefined()
})

it('shows which models a supply went to', async () => {
  const { user } = open('/supplies/white')
  await user.click(await screen.findByRole('tab', { name: 'Pakai' }))
  expect(await namesShown('Pemakaian alat')).toEqual(['W-002-WLF4 roll · 21 Des 2026'])
})
