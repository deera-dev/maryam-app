import { formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'

const texts = messages.orderReturn

export const orderReturnHistory: HistoryTables = {
  order_returns: {
    added: texts.added,
    removed: messages.delivery.removed,
    columns: {
      total: { label: texts.billDown, show: (value) => formatRupiah(Number(value)) },
      location_id: { label: texts.location },
      reason: { label: texts.reason },
    },
  },
  order_return_items: {
    added: texts.itemAdded,
    removed: messages.delivery.removed,
    columns: {
      quantity: {
        label: messages.purchase.quantity,
        show: (value) => formatPieces(Number(value)),
      },
    },
  },
}
