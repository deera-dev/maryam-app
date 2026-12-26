import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.purchase
const showDay = (value: unknown) => formatDay(String(value))
const showMoney = (value: unknown) => formatRupiah(Number(value))

export const purchaseHistoryTables: HistoryTables = {
  purchases: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      supplier_id: { label: texts.supplier },
      purchased_on: { label: texts.date, show: showDay },
      payment: {
        label: texts.payment,
        show: (value) => texts.payments[value as keyof typeof texts.payments],
      },
      cash_account_id: { label: texts.cashAccount },
      due_date: { label: texts.dueDate, show: showDay },
      total_price: { label: texts.total, show: showMoney },
      note: { label: texts.noteShort },
    },
    quiet: ['kind'],
  },
  supply_lots: {
    added: texts.lotAdded,
    removed: texts.lotRemoved,
    columns: {
      supply_id: { label: messages.supply.title },
      quantity: { label: texts.quantity, show: (value) => formatNumber(Number(value)) },
      total_price: { label: texts.total, show: showMoney },
    },
  },
  fabric_lots: {
    added: texts.lotAdded,
    removed: texts.lotRemoved,
    columns: {
      code: { label: texts.lotCode },
      fabric_id: { label: messages.fabric.title },
      fabric_colorway_id: { label: messages.color.title },
      quantity: { label: texts.quantity, show: (value) => formatNumber(Number(value)) },
      total_price: { label: texts.total, show: showMoney },
    },
    quiet: ['unit_price'],
  },
}
