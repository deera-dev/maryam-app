import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatDay, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { TaskForm } from './task-form'
import { archiveTask, getTask } from './task-requests'

const texts = messages.finishingTask
const rates = messages.finishingRate

const historyTables: HistoryTables = {
  finishing_tasks: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      name: { label: texts.name },
      sort_order: { label: messages.size.place },
    },
  },
  finishing_rates: {
    added: messages.wageRate.added,
    removed: messages.wageRate.removed,
    columns: {
      product_model_id: { label: messages.cutting.code },
      amount: {
        label: messages.wageRate.amount,
        show: (value) =>
          value === null ? rates.followsBase : formatRupiah(Number(value)),
      },
      effective_from: {
        label: messages.wageRate.from,
        show: (value) => formatDay(String(value)),
      },
    },
  },
}

export function TaskPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { taskId = '' } = useParams({ strict: false })

  return (
    <RecordPage
      key={taskId}
      table="finishing_tasks"
      recordId={taskId}
      title={texts.title}
      listPage={{ to: '/settings/finishing-tasks' }}
      historyTables={historyTables}
      duplicateText={texts.duplicate}
      load={() => getTask(client, taskId)}
      archive={(archived) => archiveTask(client, taskId, archived)}
    >
      <TaskForm taskId={taskId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
