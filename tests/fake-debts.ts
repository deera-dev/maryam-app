import type { StaffRole } from '@/shared/current-staff'
import { choiceAnswers } from './fake-choices'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

type Item = { payable_id: string; amount: number }

const debts = [
  {
    id: 'old',
    document_number: 'BL-2612-0001',
    purchase_id: 'bl-1' as string | null,
    amount: 500_000,
    paid: 200_000,
    due_date: '2020-01-15',
  },
  {
    id: 'far',
    document_number: 'BL-2612-0002',
    purchase_id: null,
    amount: 700_000,
    paid: 0,
    due_date: '2099-01-15',
  },
]

const oldDebt = {
  id: 'far',
  supplier_id: 'cotton',
  supplier_name: 'Toko Kain',
  document_number: 'BL-2612-0002',
  amount: 700_000,
  paid: 0,
  remaining: 700_000,
  incurred_on: '2026-11-02',
  due_date: '2099-01-15',
  created_at: '2026-12-24T07:20:00Z',
  created_by_name: 'Rina',
  voided_by_name: 'Rina',
  own_void_until: null,
  payments: [],
}

const payment = {
  id: 'bt-1',
  document_number: 'BT-2612-0001',
  supplier_id: 'cotton',
  supplier_name: 'Toko Kain',
  cash_account_name: 'Rekening contoh',
  amount: 900_000,
  paid_on: '2026-12-24',
  note: 'Transfer pagi',
  created_at: '2026-12-24T07:20:00Z',
  created_by_name: 'Rina',
  can_void: true,
  own_void_until: null,
}

export const debtAnswers = (paid: Item[] = []) => ({
  'POST /rest/v1/rpc/list_payables': ({ only_statuses }: { only_statuses: string[] }) => [
    debts
      .map(({ paid: before, ...debt }) => {
        const now = paid
          .filter(({ payable_id }) => payable_id === debt.id)
          .reduce((sum, { amount }) => sum + amount, before)
        return {
          ...debt,
          paid: now,
          remaining: debt.amount - now,
          supplier_id: 'cotton',
          supplier_name: 'Toko Kain',
          incurred_on: '2019-12-20',
          voided_at: null,
        }
      })
      .filter(({ remaining }) => remaining > 0 || only_statuses.includes('paid')),
  ],
  'POST /rest/v1/rpc/get_payable_totals': () => [
    { remaining: 1_000_000, late: 300_000, due_soon: 350_000 },
  ],
})

export function openDebts(path: string, role: StaffRole = 'finance') {
  const server = fakeMasters(
    'cash_accounts',
    [
      { id: 'drawer', name: 'Laci toko', archived_at: null },
      { id: 'bank', name: 'Rekening contoh', archived_at: null },
    ],
    { roles: [role] },
  )
  const paid: Item[] = []
  let voidReason: string | null = null
  let oldVoid: string | null = null
  Object.assign(server.state.answers, debtAnswers(paid), {
    'POST /rest/v1/rpc/list_suppliers': () => [
      [{ id: 'cotton', name: 'Toko Kain', phone: null, debt: 1_000_000 }],
    ],
    'GET /rest/v1/suppliers': choiceAnswers['GET /rest/v1/suppliers'],
    'POST /rest/v1/rpc/record_opening_payables': () => [2],
    'POST /rest/v1/rpc/get_opening_payable': ({ payable_id }: { payable_id: string }) => [
      payable_id === 'far'
        ? [
            {
              ...oldDebt,
              can_void: oldVoid === null,
              voided_at: oldVoid && '2026-12-24T07:25:00Z',
              void_reason: oldVoid,
            },
          ]
        : [],
    ],
    'POST /rest/v1/rpc/void_opening_payable': ({ reason }: { reason: string }) => {
      oldVoid = reason
      return [null, 204]
    },
    'POST /rest/v1/rpc/correct_opening_payable': () => [null, 204],
    'POST /rest/v1/rpc/record_payable_payment': ({ items }: { items: Item[] }) => {
      paid.push(...items)
      return ['bt-1']
    },
    'POST /rest/v1/rpc/get_payable_payment': ({
      payable_payment_id: id,
    }: {
      payable_payment_id: string
    }) => [
      id === payment.id
        ? [
            {
              ...payment,
              can_void: voidReason === null,
              voided_at: voidReason && '2026-12-24T07:25:00Z',
              voided_by_name: 'Rina',
              void_reason: voidReason,
              items: debts.map(({ id: debt, document_number, purchase_id }, index) => ({
                id: debt,
                document_number,
                purchase_id,
                amount: 450_000,
                remaining: index * 100_000,
              })),
            },
          ]
        : [],
    ],
    'POST /rest/v1/rpc/void_payable_payment': ({ reason }: { reason: string }) => {
      voidReason = reason
      return [null, 204]
    },
  })
  return { server, user: openApp(path) }
}
