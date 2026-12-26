import { formatDayAndTime, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'

const texts = messages.sale
const showMoney = (value: unknown) => formatRupiah(Number(value))
const showPieces = (value: unknown) => formatPieces(Number(value))

export const saleHistory: HistoryTables = {
  sales: {
    added: texts.sold,
    removed: messages.delivery.removed,
    columns: {
      location_id: { label: texts.store },
      customer_name: { label: texts.customerShort },
      customer_id: { label: messages.customer.listedAs },
      payment_method: {
        label: texts.payment,
        show: (value) => texts.methods[value as keyof typeof texts.methods],
      },
      discount: { label: texts.discount, show: showMoney },
      total: { label: texts.total, show: showMoney },
    },
    quiet: ['cash_account_id', 'subtotal', 'cash_received'],
  },
  sales_returns: {
    added: messages.salesReturn.added,
    removed: messages.delivery.removed,
    columns: {
      refund_method: {
        label: messages.salesReturn.refund,
        show: (value) => texts.methods[value as keyof typeof texts.methods],
      },
      total: { label: messages.salesReturn.moneyBack, show: showMoney },
      reason: { label: messages.salesReturn.reasonShort },
    },
    quiet: ['cash_account_id', 'location_id'],
  },
  sales_return_items: {
    added: messages.salesReturn.itemAdded,
    removed: messages.delivery.removed,
    columns: { quantity: { label: messages.purchase.quantity, show: showPieces } },
  },
  cash_closings: {
    added: messages.cashClosing.added,
    removed: messages.delivery.removed,
    columns: {
      location_id: { label: texts.store },
      recorded_amount: { label: messages.cashClosing.recorded, show: showMoney },
      counted_amount: { label: messages.cashClosing.counted, show: showMoney },
      difference: { label: messages.cashClosing.difference, show: showMoney },
      note: { label: messages.cashClosing.noteShort },
      checked_at: {
        label: messages.cashClosing.checkedAt,
        show: (value) => formatDayAndTime(String(value)),
      },
    },
    quiet: ['cash_account_id'],
  },
  sale_items: {
    added: texts.itemSold,
    removed: messages.delivery.removed,
    columns: {
      product_item_id: { label: messages.stockCount.item },
      quantity: { label: messages.purchase.quantity, show: showPieces },
      price: { label: messages.selling.price, show: showMoney },
    },
    quiet: ['line_number', 'listed_price', 'unit'],
  },
}
