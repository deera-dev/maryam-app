import type { StaffRole } from '@/shared/current-staff'
import { choiceAnswers } from './fake-choices'
import { fakeMasters } from './fake-masters'
import { fakeCutItems, fakePayItems, fakeSlipCuts } from './fake-pay-items'
import { fakeReports } from './fake-reports'
import { openApp } from './fake-supabase'

type Body = Record<string, unknown>

const amounts = {
  card_count: 2,
  pieces: 15,
  sewing_wage: 30_000,
  finishing_wage: 0,
  finishing_pieces: 0,
  cutting_wage: 0,
  cutting_pieces: 0,
  additions: 3000,
  deductions: 1000,
  waiting_deductions: 0,
  new_advances: 5000,
}
const account = {
  has_account: true,
  account_provider: 'Bank Contoh',
  account_number: '000111222',
  account_holder: 'Sari',
}

export function openPayroll(path: string, role: StaffRole = 'sewing', isOwner = false) {
  const sari = { id: 'sari', code: '29', name: 'Sari', archived_at: null }
  const server = fakeMasters('workers', [sari], { roles: [role], is_owner: isOwner })
  const state = {
    status: 'open',
    repayment: 0,
    owed: 25_000,
    adjustment: 'waiting',
    movedTo: null as string | null,
    movementVoided: false,
    finishing: 0,
    cuts: false,
    unpriced: 0,
  }
  const line = () => ({
    ...amounts,
    ...account,
    line_id: state.status === 'open' ? 'sari' : 'slip',
    worker_id: 'sari',
    worker_code: '29',
    worker_name: 'Sari',
    wage_payment_id: state.status === 'open' ? null : 'slip',
    document_number: state.status === 'open' ? null : 'NT-2612-0001',
    status: state.status,
    repayment: state.repayment,
    finishing_wage: state.finishing * 500,
    finishing_pieces: state.finishing,
    ...(state.cuts ? { cutting_wage: 900_000, cutting_pieces: 200 } : {}),
    balance_after: state.owed - state.repayment,
    transfer_amount:
      37_000 + state.finishing * 500 + (state.cuts ? 900_000 : 0) - state.repayment,
    paid_on: state.status === 'paid' ? '2026-12-25' : null,
  })
  const slip = () => ({
    ...line(),
    id: 'slip',
    brand_id: 'brand',
    pays_on: '2026-12-26',
    paid_by_name: 'Rina',
    cash_account_name: 'Kas contoh',
    created_at: '2026-12-25T03:00:00Z',
    created_by_name: 'Rina',
    voided_at: state.status === 'voided' ? '2026-12-25T07:20:00Z' : null,
    voided_by_name: 'Rina',
    void_reason: state.status === 'voided' ? 'Salah tingkat' : null,
  })
  const become = (changes: Partial<typeof state>) => () => {
    Object.assign(state, changes)
    return [null, 204]
  }
  Object.assign(server.state.answers, {
    'GET /rest/v1/workers': (_: unknown, query: URLSearchParams) => [
      query.get('id') ? { code: '29', name: 'Sari' } : [sari],
    ],
    'GET /rest/v1/addition_kinds': choiceAnswers['GET /rest/v1/addition_kinds'],
    'GET /rest/v1/deduction_kinds': choiceAnswers['GET /rest/v1/deduction_kinds'],
    'GET /rest/v1/cash_accounts': () => [
      [{ id: 'cash', name: 'Kas contoh', archived_at: null }],
    ],
    'POST /rest/v1/rpc/list_payroll': ({ only_statuses, search }: Body) => {
      const wanted = only_statuses as string[]
      const isShown = wanted.length === 0 || wanted.includes(state.status)
      const isFound = 'sari'.includes(String(search).toLowerCase())
      return [state.status !== 'voided' && isShown && isFound ? [line()] : []]
    },
    'POST /rest/v1/rpc/list_pay_items': () => [
      [...fakePayItems(state.finishing), ...(state.cuts ? fakeCutItems : [])],
    ],
    ...fakeReports(() => (state.status === 'open' ? null : 'slip')),
    'POST /rest/v1/rpc/list_payroll_cuts': () => [state.cuts ? fakeSlipCuts : []],
    'POST /rest/v1/rpc/count_unpriced_cuts': () => [
      { without_spreads: state.unpriced, without_rate: 0 },
    ],
    'POST /rest/v1/rpc/plan_repayment': ({ amount }: Body) =>
      become({ repayment: Number(amount) })(),
    'POST /rest/v1/rpc/move_cards_to_payday': ({ pays_on }: Body) =>
      become({ movedTo: String(pays_on) })(),
    'POST /rest/v1/rpc/list_moved_cards': () => [
      state.movedTo ? [{ pays_on: state.movedTo, cards: 1 }] : [],
    ],
    'POST /rest/v1/rpc/close_payroll': () => {
      state.status = 'unpaid'
      return [1]
    },
    'POST /rest/v1/rpc/get_wage_payment': () => [[slip()]],
    'POST /rest/v1/rpc/pay_wages': become({ status: 'paid' }),
    'POST /rest/v1/rpc/undo_wage_paid': become({ status: 'unpaid' }),
    'POST /rest/v1/rpc/void_wage_payment': become({ status: 'voided' }),
    'POST /rest/v1/rpc/list_cash_advances': () => [
      [
        {
          worker_id: 'sari',
          worker_code: '29',
          worker_name: 'Sari',
          balance: state.owed,
          last_moved_on: '2026-12-24',
        },
      ],
    ],
    'POST /rest/v1/rpc/get_cash_advance': () => [
      [{ worker_code: '29', worker_name: 'Sari', balance: state.owed }],
    ],
    'POST /rest/v1/rpc/list_cash_advance_movements': () => [
      [
        {
          id: 'repaid',
          kind: 'repayment',
          amount: 10_000,
          balance: 25_000,
          occurred_on: '2026-12-19',
          document_number: null,
          note: null,
          cash_account_name: null,
          wage_payment_id: 'slip',
          slip_number: 'NT-2612-0001',
          recorded_by_name: 'Rina',
          voided_at: null,
          void_reason: null,
        },
        {
          id: 'lent',
          kind: 'advance',
          amount: 35_000,
          balance: 35_000,
          occurred_on: '2026-12-18',
          document_number: 'KB-2612-0001',
          note: 'Contoh',
          cash_account_name: null,
          wage_payment_id: null,
          slip_number: null,
          recorded_by_name: 'Rina',
          voided_at: state.movementVoided ? '2026-12-25T07:20:00Z' : null,
          void_reason: state.movementVoided ? 'Salah tulis' : null,
        },
      ],
    ],
    'POST /rest/v1/rpc/record_cash_advance': () => [null, 204],
    'POST /rest/v1/rpc/void_cash_advance': become({ movementVoided: true }),
    'POST /rest/v1/rpc/list_pay_adjustments': () => [
      [
        {
          id: 'bonus',
          worker_id: 'sari',
          worker_code: '29',
          worker_name: 'Sari',
          direction: 'addition',
          amount: 3000,
          kind_name: 'Lembur',
          reason: 'Bonus rapi',
          occurred_on: '2026-12-24',
          status: state.adjustment,
          wage_payment_id: null,
          slip_number: null,
          recorded_by_name: 'Rina',
          void_reason: state.adjustment === 'voided' ? 'Salah orang' : null,
        },
      ],
    ],
    'POST /rest/v1/rpc/list_adjustment_people': () => [
      [
        { id: 'sari', name: 'Sari', is_recorder: false },
        { id: 'rina', name: 'Rina', is_recorder: true },
      ],
    ],
    'POST /rest/v1/rpc/record_pay_adjustment': () => [null, 204],
    'POST /rest/v1/rpc/void_pay_adjustment': become({ adjustment: 'voided' }),
  })
  return { server, state, user: openApp(path) }
}
