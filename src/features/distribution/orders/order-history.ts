import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { orderReturnHistory } from '../returns/order-return-history'

const texts = messages.order
const showMoney = (value: unknown) => formatRupiah(Number(value))
const showDay = (value: unknown) => formatDay(String(value))

export const orderHistory: HistoryTables = {
  sales_orders: {
    added: texts.added,
    removed: messages.delivery.removed,
    columns: {
      kind: {
        label: texts.kind,
        show: (kind) => texts.kinds[kind === 'online' ? 'online' : 'regional'],
      },
      customer_name: { label: texts.customer },
      customer_id: { label: messages.customer.listedAs },
      region: { label: messages.reseller.region },
      phone: { label: texts.phone },
      address: { label: texts.address },
      location_id: { label: texts.from },
      ordered_on: { label: texts.date, show: showDay },
      discount: { label: texts.discount, show: showMoney },
      shipping_fee: { label: texts.shippingFee, show: showMoney },
      note: { label: messages.purchase.noteShort },
      packed_at: { label: texts.packedStep, labelOnly: true },
      sent_at: { label: texts.sentStep, labelOnly: true },
      received_at: { label: texts.receivedStep, labelOnly: true },
      allowed_at: { label: texts.allowedOver, labelOnly: true },
      allowed_total: { label: texts.allowedTotal, show: showMoney },
      courier: { label: texts.courier },
      tracking_number: { label: texts.trackingNumber },
      allowed_total: { label: texts.allowedStep, show: showMoney },
    },
    quiet: ['reseller_id', 'delivery_number'],
  },
  sales_order_items: {
    added: texts.itemAdded,
    removed: texts.itemRemoved,
    columns: {
      product_item_id: { label: messages.stockCount.item },
      unit: {
        label: texts.unit,
        show: (unit) => texts.units[unit === 'color_set' ? 'color_set' : 'single_piece'],
      },
      quantity: {
        label: messages.purchase.quantity,
        show: (value) => formatPieces(Number(value)),
      },
      price: { label: texts.price, show: showMoney },
    },
  },
  sales_order_payments: {
    added: texts.paymentAdded,
    removed: messages.delivery.removed,
    voided: texts.paymentVoided,
    columns: {
      amount: { label: texts.amount, show: showMoney },
      cash_account_id: { label: texts.paidInto },
      paid_on: { label: texts.paidOn, show: showDay },
      order_return_id: { label: texts.fromReturn },
      credit_id: { label: texts.moneySource, show: () => texts.movedCredit },
    },
  },
  ...orderReturnHistory,
  stock_movements: {
    added: texts.stockMoved,
    removed: messages.delivery.removed,
    isShort: true,
    columns: {
      product_item_id: { label: messages.stockCount.item },
      quantity: {
        label: messages.purchase.quantity,
        show: (value) => `${Number(value) > 0 ? '+' : ''}${formatNumber(Number(value))}`,
      },
    },
  },
}
