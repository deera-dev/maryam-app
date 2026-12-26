import { formatDay, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.payroll
const showMoney = (value: unknown) => formatRupiah(Number(value))
const showDay = (value: unknown) => formatDay(String(value))

export const slipHistoryTables: HistoryTables = {
  wage_payments: {
    added: texts.locked,
    removed: texts.unlocked,
    voided: texts.unlocked,
    columns: {
      pays_on: { label: texts.week, show: showDay },
      sewing_wage: { label: texts.sewingWage, show: showMoney },
      finishing_wage: { label: texts.finishingWage, show: showMoney },
      cutting_wage: { label: texts.cuttingWage, show: showMoney },
      additions: { label: texts.additions, show: showMoney },
      deductions: { label: texts.deductions, show: showMoney },
      new_advances: { label: texts.newAdvances, show: showMoney },
      repayment: { label: texts.repayment, show: showMoney },
      transfer_amount: { label: texts.transfer, show: showMoney },
      paid_on: { label: texts.paidOn, show: showDay },
      cash_account_id: { label: messages.purchase.cashAccount },
    },
    quiet: [
      'balance_after',
      'account_kind',
      'account_provider',
      'account_number',
      'account_holder',
    ],
  },
}
