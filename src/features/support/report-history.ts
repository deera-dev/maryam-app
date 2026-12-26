import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.problemReport
const sources: Record<string, string> = texts.sources
const statuses: Record<string, string> = texts.statuses

export const reportHistoryTables: HistoryTables = {
  problem_reports: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      status: {
        label: texts.status,
        show: (value) => statuses[String(value)] ?? String(value),
      },
      source: {
        label: texts.source,
        show: (value) => sources[String(value)] ?? String(value),
      },
      reporter_id: { label: texts.reporter },
      description: { label: texts.description },
    },
    quiet: ['screen', 'app_version', 'device', 'error_log_id'],
  },
}
