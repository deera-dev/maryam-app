import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { WorkshopForm } from './workshop-form'

export function NewWorkshopPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.workshop.add}
      formName="sewing_workshop"
      page={{ to: '/settings/workshops/new' }}
      listPage={{ to: '/settings/workshops' }}
      listTitle={messages.workshop.title}
    >
      {(draftId) => (
        <WorkshopForm
          workshopId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/settings/workshops', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
