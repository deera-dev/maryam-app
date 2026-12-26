import { formatDay, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const entryTexts = messages.cashEntry
const categoryTexts = messages.cashCategory
const showMoney = (value: unknown) => formatRupiah(Number(value))

export const financeHistoryTables: HistoryTables = {
  cash_entries: {
    added: entryTexts.added,
    removed: entryTexts.removed,
    columns: {
      kind: {
        label: entryTexts.kind,
        show: (value) =>
          entryTexts.entryKinds[value as keyof typeof entryTexts.entryKinds],
      },
      cash_account_id: { label: messages.cash.account },
      to_account_id: { label: messages.cashTransfer.to },
      cash_category_id: { label: messages.cash.category },
      amount: { label: messages.cash.amount, show: showMoney },
      fee: { label: messages.cashTransfer.feeShort, show: showMoney },
      occurred_on: {
        label: messages.cash.day,
        show: (value) => formatDay(String(value)),
      },
      note: { label: messages.purchase.noteShort },
    },
  },
  cash_categories: {
    added: categoryTexts.added,
    removed: categoryTexts.removed,
    columns: {
      name: { label: categoryTexts.name },
      kind: {
        label: categoryTexts.kind,
        show: (value) => categoryTexts.kinds[value as keyof typeof categoryTexts.kinds],
      },
      is_business_expense: { label: categoryTexts.expense },
    },
    quiet: ['source_key', 'is_automatic'],
  },
}
