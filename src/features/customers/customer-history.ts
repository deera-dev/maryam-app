import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.customer

export const customerHistory: HistoryTables = {
  customers: {
    added: texts.added,
    removed: messages.delivery.removed,
    columns: {
      name: { label: texts.name },
      phone: { label: texts.phone },
      address: { label: texts.address },
      merged_into_id: { label: texts.mergedInto },
    },
  },
}
