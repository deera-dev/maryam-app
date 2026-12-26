import type { CashClosing } from '@/features/pos/closing-requests'

export const sampleDrawer = {
  account_name: 'Laci Toko 1',
  last_closed_at: '2026-12-25T10:00:00Z' as string | null,
  opening_amount: 200_000,
  cash_sales: 700_000,
  refunds: -50_000,
  others: 0,
  recorded_amount: 850_000,
  transfers: 400_000,
  qris: 0,
}

export const sampleClosing = (): CashClosing => ({
  ...sampleDrawer,
  id: 'closing',
  document_number: 'TK-2612-0001',
  location_name: 'Toko 1',
  counted_amount: 845_000,
  difference: -5000,
  note: 'Salah kembalian',
  status: 'unchecked',
  created_at: '2026-12-26T10:00:00Z',
  created_by_name: 'Rina',
  checked_at: null,
  checked_by_name: null,
  voided_at: null,
  voided_by_name: null,
  void_reason: null,
  can_check: false,
  can_void: true,
  own_void_until: null,
})

export function closingAnswers(changes: Partial<CashClosing> = {}) {
  const closing = { ...sampleClosing(), ...changes }
  let drawer = sampleDrawer
  const answers = {
    'POST /rest/v1/rpc/preview_cash_closing': () => [drawer],
    'POST /rest/v1/rpc/close_drawer': () => [null, 204],
    'POST /rest/v1/rpc/get_cash_closing': () => [[closing]],
    'POST /rest/v1/rpc/list_cash_closings': () => [
      [closing, { ...closing, id: 'even', difference: 0, note: null, status: 'even' }],
    ],
    'POST /rest/v1/rpc/check_cash_closing': () => {
      Object.assign(closing, {
        status: 'checked',
        can_check: false,
        checked_at: '2026-12-26T12:00:00Z',
        checked_by_name: 'Sari',
      })
      return [null, 204]
    },
    'POST /rest/v1/rpc/void_cash_closing': () => {
      Object.assign(closing, {
        status: 'voided',
        can_void: false,
        voided_at: '2026-12-26T10:05:00Z',
        voided_by_name: 'Rina',
        void_reason: 'Salah hitung',
      })
      return [null, 204]
    },
  }
  return {
    answers,
    moreMoney: (amount: number) => {
      drawer = {
        ...drawer,
        cash_sales: drawer.cash_sales + amount,
        recorded_amount: drawer.recorded_amount + amount,
      }
    },
  }
}
