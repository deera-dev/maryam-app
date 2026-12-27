import { formatDay, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { formatMonth } from './salary-month'

const texts = messages.salary
const advance = messages.cashAdvance
const adjustment = messages.salaryAdjustment
const showMoney = (value: unknown) => formatRupiah(Number(value))
const showDay = (value: unknown) => formatDay(String(value))
const showMonth = (value: unknown) => formatMonth(String(value))
const showFrom = (names: Record<string, string>) => (value: unknown) =>
  names[String(value)] ?? String(value)

export const salaryHistoryTables: HistoryTables = {
  staff_salaries: { added: texts.opened, removed: texts.opened, columns: {} },
  salary_components: {
    added: texts.partAdded,
    removed: texts.partRemoved,
    columns: {
      kind: { label: texts.kind, show: showFrom(texts.kinds) },
      label: { label: texts.partName },
      amount: { label: messages.payAdjustment.amount, show: showMoney },
      starts_month: { label: texts.startsMonth, show: showMonth },
      ends_month: { label: texts.endsMonth, show: showMonth },
    },
  },
  salary_payments: {
    added: texts.paidOnce,
    removed: texts.voidSlip,
    voided: texts.slipVoided,
    columns: {
      month: { label: texts.month, show: showMonth },
      amount: { label: texts.received, show: showMoney },
      repayment: { label: texts.repayment, show: showMoney },
      paid_on: { label: messages.payroll.paidOn, show: showDay },
      cash_account_id: { label: messages.purchase.cashAccount },
    },
    quiet: [
      'base',
      'allowances',
      'fixed_deductions',
      'additions',
      'deductions',
      'balance_after',
    ],
  },
  salary_adjustments: {
    added: adjustment.added,
    removed: adjustment.removed,
    voided: adjustment.removed,
    columns: {
      direction: {
        label: adjustment.direction,
        show: showFrom(adjustment.directions),
      },
      addition_kind_id: { label: messages.payAdjustment.kind },
      deduction_kind_id: { label: messages.payAdjustment.kind },
      amount: { label: messages.payAdjustment.amount, show: showMoney },
      reason: { label: messages.payAdjustment.reason },
      occurred_on: { label: messages.payAdjustment.day, show: showDay },
      salary_payment_id: { label: adjustment.onSlip, labelOnly: true },
    },
  },
  cash_advance_movements: {
    added: advance.added,
    removed: advance.removed,
    voided: advance.removed,
    columns: {
      kind: { label: advance.kind, show: showFrom(advance.kinds) },
      amount: { label: advance.amount, show: showMoney },
      occurred_on: { label: advance.day, show: showDay },
      cash_account_id: { label: messages.purchase.cashAccount },
      note: { label: messages.purchase.noteShort },
    },
  },
}
