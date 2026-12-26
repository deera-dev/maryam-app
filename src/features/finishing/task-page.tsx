import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { TaskForm } from './task-form'
import { taskHistory } from './task-history'
import { archiveTask, getTask } from './task-requests'

const texts = messages.finishingTask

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
      historyTables={taskHistory}
      duplicateText={texts.duplicate}
      load={() => getTask(client, taskId)}
      archive={(archived) => archiveTask(client, taskId, archived)}
    >
      <TaskForm taskId={taskId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
