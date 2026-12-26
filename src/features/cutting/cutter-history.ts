import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.cutter

export const cutterHistoryTables: HistoryTables = {
  cutters: {
    quiet: ['worker_id'],
    added: texts.added,
    removed: texts.removed,
    columns: { name: { label: texts.name }, initials: { label: texts.initials } },
  },
}
