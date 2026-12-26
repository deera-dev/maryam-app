import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { TaskForm } from './task-form'

const texts = messages.finishingTask

export function NewTaskPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={texts.add}
      formName="finishing_task"
      page={{ to: '/settings/finishing-tasks/new' }}
      listPage={{ to: '/settings/finishing-tasks' }}
      listTitle={texts.title}
    >
      {(draftId) => (
        <TaskForm
          taskId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/settings/finishing-tasks', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
