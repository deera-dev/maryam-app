import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { WorkerForm } from './worker-form'
import { workerEditors } from './worker-roles'

export function NewWorkerPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.worker.add}
      formName="worker"
      page={{ to: '/workers/new' }}
      listPage={{ to: '/workers' }}
      listTitle={messages.worker.title}
      roles={workerEditors}
    >
      {(draftId) => (
        <WorkerForm
          workerId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/workers', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
