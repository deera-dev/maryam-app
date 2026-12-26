import { formatDay, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.debt
const showMoney = (value: unknown) => formatRupiah(Number(value))

export const paymentHistoryTables: HistoryTables = {
  payable_payments: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      supplier_id: { label: messages.supplier.title },
      amount: { label: texts.amount, show: showMoney },
      cash_account_id: { label: messages.cashEntry.from },
      paid_on: { label: texts.paidOn, show: (value) => formatDay(String(value)) },
      note: { label: messages.purchase.noteShort },
    },
  },
  payable_payment_items: {
    added: texts.itemAdded,
    removed: texts.itemRemoved,
    columns: {
      payable_id: { label: texts.debts },
      amount: { label: texts.amount, show: showMoney },
    },
  },
}
