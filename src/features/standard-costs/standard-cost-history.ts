import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.standardCost

export const standardCostHistory: HistoryTables = {
  standard_costs: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      name: { label: texts.name },
      unit_price: {
        label: texts.price,
        show: (value) => formatRupiah(Number(value)),
      },
      quantity: { label: texts.quantity, show: (value) => formatNumber(Number(value)) },
      starts_on: { label: texts.from, show: (value) => formatDay(String(value)) },
    },
    quiet: ['sort_order'],
  },
}
