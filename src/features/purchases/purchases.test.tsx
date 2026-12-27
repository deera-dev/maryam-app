import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import type { StaffBrand, StaffRole } from '@/shared/current-staff'
import { fakeMasters, namesShown } from '../../../tests/fake-masters'
import { openApp } from '../../../tests/fake-supabase'

const kept = {
  id: 'bl-1',
  kind: 'fabric',
  document_number: 'BL-2612-0001',
  supplier_id: 'cotton' as string | null,
  supplier_name: 'Toko Kain',
  purchased_on: '2026-12-20',
  payment: 'cash',
  cash_account_name: 'Rekening contoh',
  due_date: null as string | null,
  total_price: 400_000 as number | null,
  note: null,
  created_at: '2026-12-25T07:20:00Z',
  created_by_name: 'Rina',
  voided_at: null as string | null,
  voided_by_name: null as string | null,
  void_reason: null as string | null,
  can_void: true,
  can_correct: true,
  own_void_until: '2026-12-25T07:35:00Z' as string | null,
}

function open(
  changes: Partial<typeof kept> = {},
  role: StaffRole = 'fabric_warehouse',
  permissions: StaffBrand['permissions'] = [],
) {
  let purchase = { ...kept, ...changes }
  const server = fakeMasters('fabrics', [], { roles: [role], permissions })
  const line = {
    id: 'lot-1',
    code: 'BL-2612-0001-1',
    name: 'MJF 256 Wolfis',
    detail: '1 Hitam',
    unit: purchase.kind === 'supply' ? 'roll' : 'yard',
    quantity: 20,
    used: 8,
    unit_price: purchase.total_price === null ? null : 20_000,
    is_unpriced: false,
  }
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/get_purchase': () => [
      [{ ...purchase, lines: [{ ...line, total_price: purchase.total_price }] }],
    ],
    'POST /rest/v1/rpc/void_purchase': ({ reason }: { reason: string }) => {
      purchase = {
        ...purchase,
        voided_at: '2026-12-25T07:25:00Z',
        voided_by_name: 'Rina',
        void_reason: reason,
        can_void: false,
      }
      return [null, 204]
    },
  })
  return { server, user: openApp('/purchases/bl-1') }
}

it('shows a purchase, and voids it with a reason', async () => {
  const { server, user } = open()
  expect(await screen.findByText('Tunai dari Rekening contoh')).toBeVisible()
  expect(await namesShown('Isi pembelian')).toEqual([
    'MJF 256 Wolfis · 1 Hitam20 yardBL-2612-0001-1 · Rp 400.000 · Rp 20.000 per yard',
  ])
  expect(screen.getByText(/Bisa dibatalkan sendiri sampai/)).toBeVisible()

  await user.click(screen.getByRole('button', { name: 'Batalkan pembelian' }))
  const sheet = within(await screen.findByRole('dialog', { name: 'Batalkan pembelian' }))
  await user.click(sheet.getByRole('button', { name: 'Batalkan pembelian' }))
  expect(sheet.getByLabelText('Alasan')).toHaveAccessibleDescription(
    'Isi alasannya dulu.',
  )
  expect(server.lastBody('void_purchase')).toBeUndefined()
  await user.type(sheet.getByLabelText('Alasan'), 'Salah jumlah')
  await user.click(sheet.getByRole('button', { name: 'Batalkan pembelian' }))

  expect(await screen.findByText(/Dibatalkan Rina.*Alasan: Salah jumlah/)).toBeVisible()
  expect(server.lastBody('void_purchase')).toEqual({
    purchase_id: 'bl-1',
    reason: 'Salah jumlah',
  })
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: 'Batalkan pembelian' }),
    ).not.toBeInTheDocument(),
  )
})

it('gives no time limit to who may void everything', async () => {
  open({}, 'fabric_warehouse', ['void_transaction'])
  expect(await screen.findByRole('button', { name: 'Batalkan pembelian' })).toBeVisible()
  expect(screen.queryByText(/Bisa dibatalkan sendiri sampai/)).not.toBeInTheDocument()
})

it('hides prices and voiding from who may not have them', async () => {
  open({
    payment: 'credit',
    due_date: '2027-01-20',
    total_price: null,
    can_void: false,
    own_void_until: null,
  })
  expect(await screen.findByText(/Tempo, jatuh tempo 20 Jan 2027/)).toBeVisible()
  expect(screen.queryByText(/Rp/)).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Batalkan/ })).not.toBeInTheDocument()
})

it('leads a supply purchase back to the supplies', async () => {
  open({ kind: 'supply' })
  expect(await screen.findByRole('link', { name: 'Beli alat lagi' })).toHaveAttribute(
    'href',
    '/supplies/buy',
  )
  expect(screen.getByText('20 roll')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Pembelian alat' })).toHaveAttribute(
    'href',
    '/supplies/purchases',
  )
})

it('shows finance what is left of a debt, and leads to paying it', async () => {
  const { server } = open({ payment: 'credit', due_date: '2020-01-15' }, 'finance')
  server.state.answers['POST /rest/v1/rpc/get_purchase_debt'] = () => [
    [
      {
        id: 'debt',
        supplier_id: 'cotton',
        amount: 400_000,
        paid: 100_000,
        remaining: 300_000,
        due_date: '2020-01-15',
        payments: [
          {
            id: 'bt-1',
            document_number: 'BT-2612-0001',
            paid_on: '2026-12-24',
            amount: 100_000,
          },
        ],
      },
    ],
  ]
  expect(await screen.findByText('Rp 300.000')).toBeVisible()
  expect(screen.getByText('Lewat tempo')).toBeVisible()
  expect(screen.getByRole('link', { name: 'BT-2612-0001' })).toHaveAttribute(
    'href',
    '/finance/debts/payments/bt-1',
  )
  expect(screen.getByRole('link', { name: 'Bayar tempo' })).toHaveAttribute(
    'href',
    '/finance/debts/pay?supplier=cotton&debt=debt',
  )
})
