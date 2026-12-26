import type { StaffRole } from '@/shared/current-staff'
import { fakeMasters } from './fake-masters'
import { openApp } from './fake-supabase'

type Body = Record<string, unknown>

const day = '2026-12-24'

const category = (id: string, name: string, changes: Body = {}) => ({
  id,
  name,
  kind: 'money_out',
  is_business_expense: true,
  is_automatic: false,
  source_key: null,
  archived_at: null,
  ...changes,
})

const categories = [
  category('power', 'Listrik dan air'),
  category('wages', 'Upah borongan', {
    is_automatic: true,
    is_business_expense: false,
    source_key: 'wage_payment',
  }),
  category('capital', 'Tambahan modal dari owner', {
    kind: 'money_in',
    is_business_expense: false,
  }),
]

const movement = (id: string, changes: Body) => ({
  id,
  occurred_on: day,
  kind: 'money_out',
  cash_account_id: 'bank',
  cash_account_name: 'Rekening contoh',
  other_account_name: null,
  description: null,
  is_reversal: false,
  is_reversed: false,
  recorded_by_name: 'Rina',
  ...changes,
})

const movements = [
  movement('bought', {
    amount: -300_000,
    balance: 700_000,
    category_name: 'Belanja bahan',
    description: 'Toko Kain',
    document_number: 'BL-2612-0001',
    source_type: 'purchase',
    record_id: 'purchase',
  }),
  movement('moved', {
    amount: -100_000,
    balance: 1_000_000,
    kind: 'internal',
    category_name: 'Pindah dana',
    other_account_name: 'Laci toko',
    document_number: 'KU-2612-0002',
    source_type: 'cash_entry',
    record_id: 'transfer',
    is_reversed: true,
  }),
  movement('unknown', {
    amount: 100_000,
    balance: 1_100_000,
    category_name: 'Uang masuk lain',
    document_number: 'XX-1',
    source_type: 'payable_payment',
    record_id: 'later',
    is_reversal: true,
  }),
]

export function openFinance(path: string, role: StaffRole = 'finance') {
  const accounts = [
    { id: 'drawer', name: 'Laci toko', archived_at: null },
    { id: 'bank', name: 'Rekening contoh', archived_at: null },
  ]
  const server = fakeMasters('cash_accounts', accounts, { roles: [role] })
  const state = { isOpened: false, isVoided: false, entryKind: 'transfer' }
  const balances = () =>
    accounts.map(({ id, name }) => ({
      cash_account_id: id,
      name,
      kind: id === 'bank' ? 'bank_account' : 'cash_drawer',
      archived_at: null,
      has_opening_balance: state.isOpened || id === 'drawer',
      opening: id === 'bank' ? 1_000_000 : 50_000,
      money_in: 0,
      money_out: id === 'bank' ? -300_000 : 0,
      moved: 0,
      opened: 0,
      closing: id === 'bank' ? 700_000 : 50_000,
    }))
  const entry = () => ({
    id: 'transfer',
    kind: state.entryKind,
    document_number: 'KU-2612-0002',
    cash_account_id: 'bank',
    cash_account_name: 'Rekening contoh',
    to_account_id: 'drawer',
    to_account_name: 'Laci toko',
    category_name: null,
    amount: 100_000,
    fee: 6500,
    occurred_on: day,
    note: 'Uang receh',
    created_at: '2026-12-24T07:20:00Z',
    created_by_name: 'Rina',
    voided_at: state.isVoided ? '2026-12-24T07:25:00Z' : null,
    voided_by_name: 'Rina',
    void_reason: state.isVoided ? 'Salah akun' : null,
    can_void: !state.isVoided,
    own_void_until: null,
  })
  Object.assign(server.state.answers, {
    'GET /rest/v1/cash_categories': (_: unknown, query: URLSearchParams) => {
      const asked = query.get('id')?.replace('eq.', '')
      return [asked ? (categories.find(({ id }) => id === asked) ?? null) : categories]
    },
    'POST /rest/v1/rpc/get_cash_balances': () => [balances()],
    'POST /rest/v1/rpc/list_cash_movements': () => [movements],
    'POST /rest/v1/rpc/get_cash_by_category': () => [
      [
        {
          cash_category_id: 'power',
          name: 'Listrik dan air',
          is_business_expense: true,
          money_in: 0,
          money_out: -300_000,
        },
      ],
    ],
    'POST /rest/v1/rpc/get_cash_days': () => [
      [{ day, money_in: 20_000, money_out: -300_000, closing: 750_000 }],
    ],
    'POST /rest/v1/rpc/get_cash_entry': () => [[entry()]],
    'POST /rest/v1/rpc/list_cash_transfers': () => [
      [
        {
          id: 'transfer',
          document_number: 'KU-2612-0002',
          from_account_name: 'Rekening contoh',
          to_account_name: 'Laci toko',
          amount: 100_000,
          fee: 6500,
          occurred_on: day,
          note: 'Uang receh',
          voided_at: null,
        },
      ],
    ],
    'POST /rest/v1/rpc/list_cash_categories': () => [categories],
    'POST /rest/v1/rpc/record_cash_entry': () => ['new'],
    'POST /rest/v1/rpc/record_cash_transfer': () => ['new'],
    'POST /rest/v1/rpc/record_opening_balances': () => {
      state.isOpened = true
      return [1]
    },
    'POST /rest/v1/rpc/void_cash_entry': () => {
      state.isVoided = true
      return [null, 204]
    },
    'POST /rest/v1/rpc/save_cash_category': () => [null, 204],
    'POST /rest/v1/rpc/set_cash_category_archived': () => [null, 204],
  })
  return { server, state, user: openApp(path) }
}
