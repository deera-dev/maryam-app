import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'

const texts = messages.stockCount
const showPieces = (value: unknown) => formatPieces(Number(value))

export const countHistory: HistoryTables = {
  stock_counts: {
    added: texts.started,
    removed: texts.removed,
    columns: {
      location_id: { label: messages.location.title },
      note: { label: messages.purchase.noteShort },
      finished_at: { label: texts.finished, labelOnly: true },
    },
  },
  stock_count_items: {
    added: texts.counted,
    removed: texts.takenOut,
    columns: {
      product_item_id: { label: texts.item },
      system_quantity: { label: texts.recorded, show: showPieces },
      counted_quantity: { label: texts.countedAmount, show: showPieces },
      reason: {
        label: messages.void.reason,
        show: (value) =>
          messages.stockDifference.reasons[
            value as keyof typeof messages.stockDifference.reasons
          ],
      },
      reason_note: { label: messages.purchase.noteShort },
    },
  },
}
