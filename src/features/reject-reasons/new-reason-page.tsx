import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { ReasonForm } from './reason-form'

export function NewReasonPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.rejectReason.add}
      formName="reject_reason"
      page={{ to: '/settings/reject-reasons/new' }}
      listPage={{ to: '/settings/reject-reasons' }}
      listTitle={messages.rejectReason.title}
    >
      {(draftId) => (
        <ReasonForm
          reasonId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/settings/reject-reasons', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
