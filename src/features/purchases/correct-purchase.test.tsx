import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeMasters } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'

const line = {
  id: 'lot-1',
  code: 'BL-2612-0001-1',
  name: 'MJF 256 Wolfis',
  detail: '1 Hitam',
  unit: 'yard',
  quantity: 20,
  used: 8,
  unit_price: 20_000,
  total_price: 400_000,
  is_unpriced: false,
}
const purchase = {
  id: 'bl-1',
  kind: 'fabric',
  document_number: 'BL-2612-0001',
  supplier_id: 'cotton',
  supplier_name: 'Toko Kain',
  purchased_on: '2026-12-20',
  payment: 'credit',
  cash_account_name: null,
  due_date: '2027-01-20',
  total_price: 600_000,
  note: null,
  created_at: '2026-12-25T07:20:00Z',
  created_by_name: 'Rina',
  voided_at: null,
  voided_by_name: null,
  void_reason: null,
  can_void: true,
  can_price: false,
  can_correct: true,
  own_void_until: null,
  lines: [
    line,
    {
      ...line,
      id: 'lot-2',
      detail: '2 Putih',
      quantity: 10,
      used: 0,
      total_price: 200_000,
    },
  ],
}

function open(changes: Record<string, unknown> = {}) {
  const server = fakeMasters('fabrics', [], { roles: ['admin'] })
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/get_purchase': () => [[{ ...purchase, ...changes }]],
    'POST /rest/v1/rpc/correct_purchase': () => [null, 204],
    'GET /rest/v1/suppliers': () => [
      [
        { id: 'cotton', name: 'Toko Kain', archived_at: null },
        { id: 'silk', name: 'Toko Sutra', archived_at: null },
      ],
    ],
  })
  return { server, user: openApp('/purchases/bl-1/correct') }
}

const save = () => screen.getByRole('button', { name: 'Simpan' })
const lineOf = async (name: RegExp) => within(await screen.findByRole('group', { name }))

it('corrects what was typed wrong, and sends only that', async () => {
  const { server, user } = open()
  const black = await lineOf(/1 Hitam/)
  const white = await lineOf(/2 Putih/)
  expect(screen.getByText(/^Untuk angka yang salah ketik/)).toBeVisible()
  const quantity = black.getByLabelText('Jumlah (yard)')
  expect(quantity).toHaveAccessibleDescription('Sudah dipakai 8')
  await user.clear(quantity)
  await user.type(quantity, '7,5')
  await user.click(save())
  expect(await screen.findByText('1 baris perlu dibetulkan.')).toBeVisible()
  expect(quantity).toHaveAccessibleDescription(
    'Jumlahnya tidak boleh di bawah yang sudah dipakai.',
  )
  expect(screen.getByLabelText('Alasan')).toHaveAccessibleDescription(
    'Isi alasannya dulu.',
  )
  await user.clear(quantity)
  await user.type(quantity, '12,5')
  await user.clear(white.getByLabelText('Jumlah (yard)'))
  await user.type(white.getByLabelText('Jumlah (yard)'), '0')
  expect(screen.getByText('Rp 250.000')).toBeVisible()
  await user.selectOptions(screen.getByLabelText('Supplier'), 'Toko Sutra')
  await user.type(screen.getByLabelText('Alasan'), 'Salah ketik')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('correct_purchase')).toMatchObject({
      purchase_id: 'bl-1',
      supplier_id: 'silk',
      due_date: '2027-01-20',
      lines: [
        { lot_id: 'lot-1', quantity: 12.5, unit_price: 20_000, total_price: null },
        { lot_id: 'lot-2', quantity: 0 },
      ],
      reason: 'Salah ketik',
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/purchases/bl-1'))
})

it('corrects supplies by what was paid for them', async () => {
  const { server, user } = open({
    kind: 'supply',
    payment: 'cash',
    due_date: null,
    lines: [{ ...line, unit: 'roll', detail: '', used: 0 }],
  })
  const thread = await lineOf(/Wolfis/)
  expect(screen.queryByLabelText('Jatuh tempo')).not.toBeInTheDocument()
  await user.clear(thread.getByLabelText('Jumlah (roll)'))
  await user.type(thread.getByLabelText('Jumlah (roll)'), '0')
  await user.type(screen.getByLabelText('Alasan'), 'Salah ketik')
  await user.click(save())
  expect(await screen.findByText(/^Sisakan minimal satu barang/)).toBeVisible()
  await user.type(thread.getByLabelText('Jumlah (roll)'), '1')
  await user.clear(thread.getByLabelText('Jumlah (roll)'))
  await user.type(thread.getByLabelText('Jumlah (roll)'), '20')
  await user.clear(thread.getByLabelText('Total'))
  await user.type(thread.getByLabelText('Total'), '450000')
  await user.click(save())
  await waitFor(() =>
    expect(server.lastBody('correct_purchase')).toMatchObject({
      lines: [{ lot_id: 'lot-1', quantity: 20, unit_price: null, total_price: 450_000 }],
    }),
  )
})

it('keeps the form from who may not correct it', async () => {
  open({ can_correct: false })
  expect(await screen.findByText(/^Belum ada izin/)).toBeVisible()
})
