import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.supplier

export const supplierHistoryTables: HistoryTables = {
  suppliers: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      name: { label: texts.name },
      phone: { label: texts.phone },
      address: { label: texts.address },
    },
  },
}
