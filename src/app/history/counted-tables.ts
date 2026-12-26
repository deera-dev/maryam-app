import { formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { showFrom } from './production-tables'

const texts = messages.historyList
const count = messages.stockCount
const item = { label: count.item }
const reason = {
  label: texts.differenceReason,
  show: showFrom(messages.stockDifference.reasons),
}
const showPieces = (value: unknown) => formatPieces(Number(value))
const quantity = { label: messages.purchase.quantity, show: showPieces }

export const countedTables: HistoryTables = {
  delivery_note_items: {
    added: messages.delivery.itemSent,
    removed: messages.delivery.removed,
    isShort: true,
    columns: {
      product_item_id: item,
      sent_quantity: quantity,
      received_quantity: { label: texts.received, show: showPieces },
      reason,
      reason_note: { label: texts.differenceNote },
      settlement: { label: texts.settlement, show: showFrom(texts.settlements) },
    },
  },
  finishing_batch_items: {
    added: messages.finishingBatch.itemSent,
    removed: messages.finishingBatch.removed,
    isShort: true,
    columns: {
      product_item_id: item,
      quantity,
      received_quantity: { label: texts.received, show: showPieces },
    },
  },
  stock_count_items: {
    added: count.counted,
    removed: count.takenOut,
    columns: {
      product_item_id: item,
      system_quantity: { label: count.recorded, show: showPieces },
      counted_quantity: { label: count.countedAmount, show: showPieces },
      reason,
      reason_note: { label: texts.differenceNote },
    },
  },
  sewing_card_items: {
    added: messages.sewingCard.itemAdded,
    removed: messages.sewingCard.itemRemoved,
    isShort: true,
    columns: { cutting_result_id: { label: messages.color.title }, quantity },
  },
  sales_return_items: {
    added: messages.salesReturn.itemAdded,
    removed: messages.delivery.removed,
    isShort: true,
    columns: { sale_item_id: item, quantity },
  },
  order_return_items: {
    added: messages.orderReturn.itemAdded,
    removed: messages.delivery.removed,
    isShort: true,
    columns: { sales_order_item_id: item, quantity },
  },
  sale_items: {
    added: messages.sale.itemSold,
    removed: messages.delivery.removed,
    isShort: true,
    columns: {
      product_item_id: item,
      quantity,
      price: {
        label: messages.selling.price,
        show: (value) =>
          messages.order.priceEach.replace('{price}', formatRupiah(Number(value))),
      },
    },
    quiet: ['line_number', 'listed_price', 'unit'],
  },
}
