import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'

const texts = messages.openingStock

export const openingHistory: HistoryTables = {
  stock_openings: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      product_model_id: { label: messages.cutting.code },
      location_id: { label: messages.location.title },
      note: { label: messages.purchase.noteShort },
    },
  },
  stock_movements: {
    added: messages.stockMovement.title,
    removed: messages.stockMovement.title,
    isShort: true,
    columns: {
      quantity: {
        label: messages.purchase.quantity,
        show: (value) => formatPieces(Number(value)),
      },
    },
  },
}
