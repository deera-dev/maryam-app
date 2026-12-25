import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { today } from '@/shared/format'
import { choiceAnswers } from '../../../tests/fake-choices'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'
import { tableShown } from '../../../tests/table-shown'

const lot = (changes: Record<string, unknown> = {}) => ({
  id: 'lot-1',
  purchase_id: 'bl-1',
  code: 'BL-2612-0001-1',
  fabric_name: 'MJF 256 Wolfis',
  colorway_name: '1 Hitam',
  unit: 'yard',
  quantity: 20,
  remaining: 20,
  supplier_name: 'Toko Kain',
  purchased_on: '2026-12-20',
  payment: 'cash',
  price_per_unit: 20_000,
  total_price: 400_000,
  voided_at: null,
  ...changes,
})

function open(path: string, unit: 'yard' | 'panel' = 'yard', last: unknown = null) {
  const wolfis = {
    id: 'wolfis',
    name: 'Wolfis',
    vendor_code: 'MJF 256',
    unit,
    supplier_id: 'cotton',
    remaining: 15.5,
    colors: [],
    archived_at: null,
    fabric_colorways: [],
  }
  const server = fakeMasters('fabrics', [wolfis], { roles: ['fabric_warehouse'] })
  const colorway = { code: '1', color_name: 'Hitam', remaining: 0, archived_at: null }
  Object.assign(server.state.answers, {
    ...choiceAnswers,
    'POST /rest/v1/rpc/get_fabric_stock': () => [
      [
        { ...colorway, colorway_id: 'w1' },
        { ...colorway, colorway_id: 'w2', code: '2', color_name: 'Putih' },
        { ...colorway, colorway_id: 'w3', color_name: 'Merah', archived_at: 'x' },
      ],
    ],
    'POST /rest/v1/rpc/get_last_fabric_purchase': () => [last ? [last] : []],
    'POST /rest/v1/rpc/preview_fabric_purchase': () => [
      { total_quantity: 30.5, total_price: 610_000 },
    ],
    'POST /rest/v1/rpc/record_fabric_purchase': () => ['BL-2612-0001'],
    'POST /rest/v1/rpc/get_purchase': () => [[]],
    'POST /rest/v1/rpc/list_fabric_lots': () => [
      [lot(), lot({ id: 'lot-2', remaining: 5, payment: 'credit', total_price: null })],
    ],
    'POST /rest/v1/rpc/get_fabric_capital': () => [[]],
  })
  return { server, user: openApp(path) }
}

async function pickWolfis(user: ReturnType<typeof openApp>) {
  await user.click(await screen.findByRole('button', { name: 'Bahan' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Pilih bahan' }))
  await user.click(await sheet.findByRole('button', { name: /MJF 256 Wolfis/ }))
}

it('receives a fabric in several colors, paid from a cash account', async () => {
  const { server, user } = open('/fabrics/receive')
  await user.click(await screen.findByRole('button', { name: 'Simpan' }))
  expect(await screen.findAllByText('Pilih dulu.')).not.toHaveLength(0)

  await pickWolfis(user)
  await user.type(await screen.findByLabelText('1 · Hitam'), '20')
  await user.type(screen.getByLabelText('2 · Putih'), '10,5')
  expect(screen.queryByLabelText(/Merah/)).not.toBeInTheDocument()
  await user.type(screen.getByLabelText('Harga per yard'), '20000')
  expect(screen.getByLabelText('Harga per yard')).toHaveValue('Rp 20.000')
  expect(await screen.findByText('Total 30,5 yard')).toBeVisible()
  expect(screen.getByText('Rp 610.000')).toBeVisible()
  expect(screen.getByLabelText('Supplier')).toHaveValue('cotton')
  await user.selectOptions(screen.getByLabelText('Dibayar dari'), 'Rekening contoh')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))

  await waitFor(() =>
    expect(server.lastBody('record_fabric_purchase')).toMatchObject({
      fabric_id: 'wolfis',
      supplier_id: 'cotton',
      purchased_on: today(),
      unit: 'yard',
      unit_price: 20_000,
      payment: 'cash',
      cash_account_id: 'bank',
      colorways: [
        { colorway_id: 'w1', quantity: 20 },
        { colorway_id: 'w2', quantity: 10.5 },
      ],
    }),
  )
  expect(user.history.location.pathname).toMatch(/^\/purchases\//)
})

it('starts from the last purchase, and asks for a due date on credit', async () => {
  const { server, user } = open('/fabrics/receive', 'panel', {
    supplier_id: 'cotton',
    payment: 'credit',
    cash_account_id: null,
    unit_price: 95_000,
  })
  await pickWolfis(user)
  await waitFor(() =>
    expect(screen.getByLabelText('Harga per panel')).toHaveValue('Rp 95.000'),
  )
  expect(screen.queryByLabelText('Diukur dalam')).not.toBeInTheDocument()
  expect(screen.queryByLabelText('Dibayar dari')).not.toBeInTheDocument()
  await user.type(await screen.findByLabelText('1 · Hitam'), '2,5')
  await user.type(screen.getByLabelText('Jatuh tempo'), today())
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  expect(await screen.findByText('Isi jumlah panel tanpa koma.')).toBeVisible()

  await user.clear(screen.getByLabelText('1 · Hitam'))
  await user.type(screen.getByLabelText('1 · Hitam'), '3')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('record_fabric_purchase')).toMatchObject({
      unit: 'panel',
      payment: 'credit',
      due_date: today(),
      colorways: [{ colorway_id: 'w1', quantity: 3 }],
    }),
  )
  expect(server.lastBody('record_fabric_purchase')).not.toHaveProperty('cash_account_id')
})

it('lists what came in, and narrows it by date', async () => {
  const { server, user } = open('/fabrics/lots')
  const [paid, owed] = await namesShown('Bahan masuk')
  expect(paid).toContain('Rp 400.000')
  expect(owed).toContain('20 yard, sisa 5 yard')
  expect(owed).toContain('Tempo')

  await user.click(screen.getByRole('button', { name: 'Filter' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Filter' }))
  await user.type(sheet.getByLabelText('Dari tanggal'), '2026-12-01')
  await user.type(sheet.getByLabelText('Sampai tanggal'), '2026-12-24')
  await user.click(sheet.getByRole('checkbox', { name: 'Tempo' }))
  await waitFor(() =>
    expect(server.lastBody('list_fabric_lots')).toMatchObject({
      purchased_from: '2026-12-01',
      purchased_until: '2026-12-24',
      only_payments: ['credit'],
    }),
  )
  await user.keyboard('{Escape}')
  const dates = await screen.findByRole('button', { name: /Hapus filter .*Des 2026/ })
  await user.click(dates)
  await waitFor(() =>
    expect(server.lastBody('list_fabric_lots')).not.toHaveProperty('purchased_from'),
  )
})

it('shows what came in of one fabric', async () => {
  const { server, user } = open('/fabrics/wolfis')
  await user.click(await screen.findByRole('tab', { name: 'Masuk' }))
  expect(await namesShown('Bahan masuk')).toHaveLength(2)
  expect(server.lastBody('list_fabric_lots')).toMatchObject({ only_fabric_id: 'wolfis' })
  await user.click(screen.getByRole('button', { name: 'Tabel' }))
  const { headings, rows } = await tableShown('Bahan masuk')
  expect(headings.slice(3)).toEqual(['Masuk', 'Sisa', 'Harga satuan (Rp)', 'Total (Rp)'])
  expect(rows.map(({ cells }) => cells)).toEqual([
    ['Toko Kain', '20 Des 2026', '20 yard', '20 yard', '20.000', '400.000'],
    ['Toko Kain', '20 Des 2026 · Tempo', '20 yard', '5 yard', '20.000', '-'],
  ])
})
