import { formatDay, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { showFrom } from './production-tables'

const texts = messages.historyList
const adjustment = messages.payAdjustment
const advance = messages.cashAdvance

const showDay = (value: unknown) => formatDay(String(value))
const showMoney = (value: unknown) => formatRupiah(Number(value))

export const moneyTables: HistoryTables = {
  cash_movements: {
    added: messages.cash.title,
    removed: messages.delivery.removed,
    columns: {
      cash_account_id: { label: messages.cash.account },
      amount: {
        label: messages.cash.amount,
        show: (value) => `${Number(value) > 0 ? '+' : ''}${showMoney(value)}`,
      },
      cash_category_id: { label: messages.cash.category },
    },
    quiet: ['occurred_on'],
  },
  payables: {
    added: texts.debtAdded,
    removed: messages.delivery.removed,
    voided: texts.debtVoided,
    columns: {
      supplier_id: { label: messages.supplier.title },
      amount: { label: messages.cash.amount, show: showMoney },
      due_date: { label: messages.debt.dueDate, show: showDay },
    },
    quiet: ['incurred_on'],
  },
  cash_advance_movements: {
    added: advance.added,
    removed: texts.advanceRemoved,
    voided: advance.removed,
    columns: {
      kind: { label: advance.kind, show: showFrom(advance.kinds) },
      amount: { label: advance.amount, show: showMoney },
      occurred_on: { label: advance.day, show: showDay },
      cash_account_id: { label: messages.purchase.cashAccount },
      wage_payment_id: { label: messages.sewingCard.onSlip },
      salary_payment_id: { label: messages.salaryAdjustment.onSlip },
      note: { label: messages.purchase.noteShort },
    },
  },
  pay_adjustments: {
    added: messages.salaryAdjustment.added,
    removed: texts.adjustmentRemoved,
    voided: messages.salaryAdjustment.removed,
    columns: {
      direction: { label: adjustment.direction, show: showFrom(adjustment.directions) },
      addition_kind_id: { label: adjustment.kind },
      deduction_kind_id: { label: adjustment.kind },
      amount: { label: adjustment.amount, show: showMoney },
      reason: { label: adjustment.reason },
      occurred_on: { label: adjustment.day, show: showDay },
      wage_payment_id: { label: messages.sewingCard.onSlip },
    },
  },
  planned_repayments: {
    added: texts.repaymentPlanned,
    removed: texts.repaymentRemoved,
    columns: {
      amount: { label: messages.payroll.repayment, show: showMoney },
      pays_on: { label: messages.payroll.week, show: showDay },
    },
    quiet: ['exceeds_wage'],
  },
  deduction_proposals: {
    added: texts.deductionProposed,
    removed: texts.deductionRemoved,
    voided: texts.deductionVoided,
    columns: {
      worker_id: { label: messages.workerPicker.label },
      quantity: { label: messages.inspection.pieces },
      amount: { label: messages.cash.amount, show: showMoney },
      decision: {
        label: messages.deduction.decision,
        show: showFrom(messages.deduction.decisions),
      },
      wage_payment_id: { label: messages.sewingCard.onSlip },
      note: { label: messages.purchase.noteShort },
    },
    quiet: ['finishing_defect_id'],
  },
  salary_payment_lines: {
    added: texts.salaryLine,
    removed: messages.delivery.removed,
    columns: {
      kind: { label: messages.salary.kind, show: showFrom(messages.salary.kinds) },
      label: { label: messages.salary.partName },
      amount: { label: messages.cash.amount, show: showMoney },
    },
    quiet: ['salary_payment_id'],
  },
}
