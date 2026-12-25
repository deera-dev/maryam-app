import { formatDay, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.workshop
const rates = messages.wageRate

export const workshopHistoryTables: HistoryTables = {
  sewing_workshops: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      code: { label: texts.code },
      name: { label: texts.name },
      phone: { label: texts.phone },
      note: { label: texts.noteShort },
    },
  },
  wage_rates: {
    added: rates.added,
    removed: rates.removed,
    columns: {
      level: {
        label: rates.level,
        show: (value) => rates.levels[value as keyof typeof rates.levels],
      },
      amount: { label: rates.amount, show: (value) => formatRupiah(Number(value)) },
      effective_from: { label: rates.from, show: (value) => formatDay(String(value)) },
    },
  },
}
