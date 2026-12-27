import { choiceAnswers } from './fake-choices'

const day = '2026-12-24'
const voidedAt = '2026-12-25T07:20:00Z'

type State = { owed: number; adjustment: string; isAdvanceVoided: boolean }

export function staffMoneyAnswers(state: State) {
  return {
    'POST /rest/v1/rpc/list_staff_cash_advances': () => [
      [
        {
          staff_id: 'rina',
          staff_name: 'Rina Contoh',
          balance: state.owed,
          last_moved_on: day,
        },
      ],
    ],
    'POST /rest/v1/rpc/list_staff_cash_advance_movements': () => [
      [
        {
          id: 'taken',
          kind: 'repayment',
          amount: 100_000,
          balance: 200_000,
          occurred_on: day,
          document_number: null,
          note: null,
          cash_account_name: null,
          salary_payment_id: 'slip',
          slip_number: 'NT-2612-0001',
          recorded_by_name: 'Rina',
          voided_at: null,
          void_reason: null,
        },
        {
          id: 'lent',
          kind: 'advance',
          amount: 300_000,
          balance: 300_000,
          occurred_on: '2026-12-01',
          document_number: 'KB-2612-0001',
          note: 'Contoh',
          cash_account_name: 'Kas contoh',
          salary_payment_id: null,
          slip_number: null,
          recorded_by_name: 'Rina',
          voided_at: state.isAdvanceVoided ? voidedAt : null,
          void_reason: state.isAdvanceVoided ? 'Salah tulis' : null,
        },
      ],
    ],
    'POST /rest/v1/rpc/record_staff_cash_advance': () => [null, 204],
    'POST /rest/v1/rpc/void_staff_cash_advance': () => {
      state.isAdvanceVoided = true
      return [null, 204]
    },
    'GET /rest/v1/addition_kinds': choiceAnswers['GET /rest/v1/addition_kinds'],
    'GET /rest/v1/deduction_kinds': choiceAnswers['GET /rest/v1/deduction_kinds'],
    'POST /rest/v1/rpc/list_adjustment_people': () => [
      [{ id: 'rina', name: 'Rina Contoh', is_recorder: false }],
    ],
    'POST /rest/v1/rpc/list_salary_adjustments': () => [
      [
        {
          id: 'overtime',
          staff_id: 'rina',
          staff_name: 'Rina Contoh',
          direction: 'addition',
          amount: 100_000,
          kind_name: 'Lembur',
          reason: 'Toko ramai',
          occurred_on: day,
          status: state.adjustment,
          salary_payment_id: state.adjustment === 'used' ? 'slip' : null,
          slip_number: state.adjustment === 'used' ? 'NT-2612-0001' : null,
          recorded_by_name: 'Rina',
          void_reason: state.adjustment === 'voided' ? 'Salah orang' : null,
        },
      ],
    ],
    'POST /rest/v1/rpc/record_salary_adjustment': () => [null, 204],
    'POST /rest/v1/rpc/void_salary_adjustment': () => {
      state.adjustment = 'voided'
      return [null, 204]
    },
  }
}
