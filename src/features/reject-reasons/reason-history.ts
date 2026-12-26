import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.rejectReason

export const reasonHistory: HistoryTables = {
  reject_reasons: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      name: { label: texts.name },
      is_sewing_fault: { label: texts.causes.sewing },
    },
  },
}
