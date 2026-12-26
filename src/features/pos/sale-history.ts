import { formatRupiah } from '@/shared/format'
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
      payment_method: {
        label: texts.payment,
        show: (value) => texts.methods[value as keyof typeof texts.methods],
      },
      discount: { label: texts.discount, show: showMoney },
      total: { label: texts.total, show: showMoney },
    },
  },
  sale_items: {
    added: texts.itemSold,
    removed: messages.delivery.removed,
    columns: {
      product_item_id: { label: messages.stockCount.item },
      quantity: { label: messages.purchase.quantity, show: showPieces },
      price: { label: messages.selling.price, show: showMoney },
    },
  },
}
