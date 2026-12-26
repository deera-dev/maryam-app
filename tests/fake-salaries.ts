import { thisMonth } from '@/features/salaries/salary-month'
import type { StaffBrand, StaffRole } from '@/shared/current-staff'
import { fakeMasters } from './fake-masters'
import { staffMoneyAnswers } from './fake-staff-money'
import { openApp } from './fake-supabase'

type Body = Record<string, unknown>
type Status = 'unset' | 'unpaid' | 'paid'

const day = '2026-12-24'
const voidedAt = '2026-12-25T07:20:00Z'
export const salaryMonth = thisMonth()

const lines = [
  { id: 'base', kind: 'base', label: null, amount: 3_000_000, fits: true },
  { id: 'meal', kind: 'allowance', label: 'Uang makan', amount: 500_000, fits: true },
  { id: 'dues', kind: 'fixed_deduction', label: 'Iuran', amount: 50_000, fits: true },
  { id: 'bonus', kind: 'addition', label: 'Lembur', amount: 100_000, fits: true },
]

export function fakeSalaries(
  role: StaffRole = 'finance',
  permissions: StaffBrand['permissions'] = ['view_salary'],
  isOwner = false,
) {
  const server = fakeMasters(
    'cash_accounts',
    [
      { id: 'cash', name: 'Kas contoh', archived_at: null },
      { id: 'bank', name: 'Rekening contoh', archived_at: null },
    ],
    { roles: [role], permissions, is_owner: isOwner },
  )
  const state = {
    month: salaryMonth,
    payDay: 31,
    rina: 'unpaid' as Status,
    budi: 'unset' as Status,
    isBudiClosed: false,
    owed: 200_000,
    repayment: 50_000,
    nextChange: null as string | null,
    isSlipVoided: false,
    adjustment: 'waiting',
    isAdvanceVoided: false,
    items: lines as Body[],
  }
  const net = () => 3_550_000 - state.repayment
  const rina = () => ({
    staff_id: 'rina',
    staff_name: 'Rina Contoh',
    is_closed: false,
    status: state.rina,
    base: 3_000_000,
    allowances: 500_000,
    fixed_deductions: 50_000,
    additions: 100_000,
    deductions: 0,
    waiting_deductions: 0,
    repayment: state.repayment,
    amount: net(),
    balance: state.owed,
    salary_payment_id: state.rina === 'paid' ? 'slip' : null,
    document_number: state.rina === 'paid' ? 'NT-2612-0001' : null,
    paid_on: state.rina === 'paid' ? day : null,
  })
  const budi = () => ({
    ...rina(),
    staff_id: 'budi',
    staff_name: 'Budi Contoh',
    is_closed: state.isBudiClosed,
    status: state.budi,
    base: state.budi === 'unset' ? 0 : 1_000_000,
    allowances: 0,
    fixed_deductions: 0,
    additions: 0,
    deductions: state.budi === 'unset' ? 0 : 20_000,
    repayment: 0,
    balance: 0,
    amount: state.budi === 'unset' ? 0 : 980_000,
    salary_payment_id: null,
    document_number: null,
    paid_on: null,
  })
  const slip = () => ({
    ...rina(),
    id: 'slip',
    month: state.month,
    amount: net(),
    balance_after: state.owed - state.repayment,
    cash_account_name: 'Kas contoh' as string | null,
    paid_on: day,
    document_number: 'NT-2612-0001',
    created_at: '2026-12-24T03:00:00Z',
    created_by_name: 'Rina',
    voided_at: state.isSlipVoided ? voidedAt : null,
    voided_by_name: state.isSlipVoided ? 'Rina' : null,
    void_reason: state.isSlipVoided ? 'Salah orang' : null,
    lines,
  })
  const become = (changes: Partial<typeof state>) => () => {
    Object.assign(state, changes)
    return [null, 204]
  }

  Object.assign(server.state.answers, {
    'GET /rest/v1/locations': () => [[{ value: 'store', label: 'Toko contoh' }]],
    'POST /rest/v1/rpc/get_salary_month': () => [
      { month: state.month, due_on: '2026-12-31', pay_day: state.payDay },
    ],
    'POST /rest/v1/rpc/set_pay_day': ({ pay_day }: Body) =>
      become({ payDay: Number(pay_day) })(),
    'POST /rest/v1/rpc/list_salaries': (body: Body) => {
      const wanted = (body.only_statuses ?? []) as string[]
      return [
        [budi(), rina()].filter(
          ({ staff_id, staff_name, status }) =>
            (!body.only_staff_id || body.only_staff_id === staff_id) &&
            (wanted.length === 0 || wanted.includes(status)) &&
            staff_name.toLowerCase().includes(String(body.search ?? '').toLowerCase()),
        ),
      ]
    },
    'POST /rest/v1/rpc/list_salary_items': ({ staff_id }: Body) => [
      staff_id === 'rina' ? state.items : [],
    ],
    'POST /rest/v1/rpc/get_staff_salary': ({ staff_id }: Body) => {
      const person = [rina(), budi()].find((one) => one.staff_id === staff_id)
      if (!person) return [[]]
      return [
        [
          {
            staff_name: person.staff_name,
            is_closed: person.is_closed,
            balance: person.balance,
            staff_salary_id: staff_id === 'rina' ? 'book' : null,
            next_change: state.nextChange,
          },
        ],
      ]
    },
    'POST /rest/v1/rpc/save_salary_components': become({ rina: 'unpaid' }),
    'POST /rest/v1/rpc/pay_salaries': become({ rina: 'paid' }),
    'POST /rest/v1/rpc/get_salary_payment': ({ salary_payment_id }: Body) => [
      salary_payment_id === 'slip' ? [slip()] : [],
    ],
    'POST /rest/v1/rpc/void_salary_payment': become({ isSlipVoided: true }),
    'POST /rest/v1/rpc/list_salary_payments': () => [[slip()]],
    ...staffMoneyAnswers(state),
  })
  return { server, state }
}

export function openSalaries(path: string, ...access: Parameters<typeof fakeSalaries>) {
  const fake = fakeSalaries(...access)
  return { ...fake, user: openApp(path) }
}
