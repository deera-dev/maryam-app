import { formatDay, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.finishingTask
const rates = messages.finishingRate

export const taskHistory: HistoryTables = {
  finishing_tasks: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      name: { label: texts.name },
      sort_order: { label: messages.size.place },
    },
  },
  finishing_rates: {
    added: messages.wageRate.added,
    removed: messages.wageRate.removed,
    columns: {
      product_model_id: { label: messages.cutting.code },
      amount: {
        label: messages.wageRate.amount,
        show: (value) =>
          value === null ? rates.followsBase : formatRupiah(Number(value)),
      },
      effective_from: {
        label: messages.wageRate.from,
        show: (value) => formatDay(String(value)),
      },
    },
  },
}
