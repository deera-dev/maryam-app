import { formatDay, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const rates = messages.wageRate

export const cuttingRateHistory: HistoryTables = {
  cutting_rates: {
    added: rates.added,
    removed: rates.removed,
    columns: {
      spreads: {
        label: messages.cuttingWage.fieldShort,
        show: (value) => messages.cuttingWage.spreads.replace('{amount}', String(value)),
      },
      amount: { label: rates.amount, show: (value) => formatRupiah(Number(value)) },
      effective_from: { label: rates.from, show: (value) => formatDay(String(value)) },
    },
  },
}
