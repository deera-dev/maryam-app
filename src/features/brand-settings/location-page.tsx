import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { LocationForm } from './location-form'
import { archiveLocation, getLocation } from './master-requests'
import { RecordPage } from './record-page'
import { refreshMasters } from './refresh-masters'

const texts = messages.location

export function LocationPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { locationId = '' } = useParams({ strict: false })

  return (
    <RecordPage
      key={locationId}
      table="locations"
      recordId={locationId}
      title={texts.title}
      duplicateText={texts.duplicate}
      load={() => getLocation(client, locationId)}
      archive={(archived) => archiveLocation(client, locationId, archived)}
    >
      <LocationForm locationId={locationId} onSaved={() => refreshMasters(queryClient)} />
    </RecordPage>
  )
}
