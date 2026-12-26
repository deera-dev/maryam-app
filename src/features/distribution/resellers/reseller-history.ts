import { formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.reseller

export const resellerHistory: HistoryTables = {
  resellers: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      name: { label: texts.name },
      region: { label: texts.region },
      phone: { label: texts.phone },
      address: { label: texts.address },
      debt_limit: {
        label: texts.debtLimit,
        show: (value) => formatRupiah(Number(value)),
      },
      customer_id: { label: messages.customer.listedAs },
      debt_limit: {
        label: texts.debtLimit,
        show: (value) => formatRupiah(Number(value)),
      },
    },
  },
}
