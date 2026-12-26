import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.fixedCost
const showMoney = (value: unknown) => formatRupiah(Number(value))

export const fixedCostHistory: HistoryTables = {
  fixed_cost_sheets: {
    added: texts.sheetAdded,
    removed: texts.sheetRemoved,
    columns: {
      starts_on: { label: texts.from, show: (value) => formatDay(String(value)) },
      rounding_step: { label: texts.roundingShort, show: showMoney },
      is_replaced: { label: texts.statuses.replaced, isOnlyChange: true },
    },
  },
  fixed_costs: {
    added: texts.lineAdded,
    removed: texts.lineRemoved,
    columns: {
      name: { label: texts.name },
      location_id: { label: texts.place },
      amount: { label: texts.each, show: showMoney },
      yearly_total: { label: texts.yearlyTotal, show: showMoney },
      yearly_pieces: {
        label: texts.yearlyPieces,
        show: (value) => formatNumber(Number(value)),
      },
    },
    quiet: ['fixed_cost_sheet_id', 'sort_order'],
  },
}
