import { formatNumber, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.cuttingWage
const showMoney = (value: unknown) => formatRupiah(Number(value))
const showNumber = (value: unknown) => formatNumber(Number(value))

const corrections = messages.correction

export const cuttingWageHistory: HistoryTables = {
  cutting_wages: {
    added: texts.recorded,
    removed: texts.removed,
    columns: {
      spreads: { label: texts.fieldShort, show: showNumber },
      rate: { label: texts.rate, show: showMoney },
    },
    quiet: ['has_own_rate'],
  },
  cutting_wage_payments: {
    added: texts.paid,
    removed: texts.unpaid,
    isShort: true,
    columns: {
      wage_payment_id: { label: messages.sewingCard.onSlip },
      pieces: { label: texts.pieces, show: showNumber },
      amount: { label: texts.title, show: showMoney },
    },
    quiet: ['spreads', 'rate', 'is_correction'],
  },
  wage_corrections: {
    added: corrections.settled,
    removed: corrections.unsettled,
    isShort: true,
    columns: {
      wage_payment_id: { label: messages.sewingCard.onSlip },
      amount: {
        label: messages.payroll.kinds.wage_correction,
        show: (value) => formatRupiah(Number(value)),
      },
    },
    quiet: ['finishing_work_log_id'],
  },
}
