import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'

const texts = messages.delivery
const showPieces = (value: unknown) => formatPieces(Number(value))

export const deliveryHistory: HistoryTables = {
  delivery_notes: {
    added: texts.sent,
    removed: texts.removed,
    columns: {
      from_location_id: { label: texts.from },
      to_location_id: { label: texts.to },
      note: { label: messages.purchase.noteShort },
      received_at: { label: texts.received, labelOnly: true },
    },
  },
  delivery_note_items: {
    added: texts.itemSent,
    removed: texts.removed,
    columns: {
      product_item_id: { label: messages.stockCount.item },
      sent_quantity: { label: messages.purchase.quantity, show: showPieces },
      received_quantity: { label: texts.itemReceived, labelOnly: true },
      reason: { label: messages.stockCount.reasonFilled, labelOnly: true },
      reason_note: { label: messages.stockCount.noteFilled, labelOnly: true },
      settlement: { label: texts.differenceSettled, labelOnly: true },
    },
  },
}
