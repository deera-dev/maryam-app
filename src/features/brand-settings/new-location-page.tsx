import { useNavigate } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { LocationForm } from './location-form'

export function NewLocationPage() {
  const navigate = useNavigate()

  return (
    <NewRecordPage
      title={messages.location.add}
      formName="location"
      page={{ to: '/settings/locations/new' }}
      listPage={{ to: '/settings/locations' }}
      listTitle={messages.location.title}
    >
      {(draftId) => (
        <LocationForm
          locationId={null}
          draftId={draftId}
          onSaved={() => navigate({ to: '/settings/locations', replace: true })}
        />
      )}
    </NewRecordPage>
  )
}
