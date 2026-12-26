import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { LocationForm } from './location-form'
import { archiveLocation, getLocation } from './master-requests'
import { settingsHistoryTables } from './settings-history'
import { StoreAccountsForm } from './store-accounts-form'

const texts = messages.location

export function LocationPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { locationId = '' } = useParams({ strict: false })

  const location = useQuery({
    queryKey: ['locations', 'detail', locationId],
    queryFn: () => getLocation(client, locationId),
  })

  return (
    <RecordPage
      key={locationId}
      table="locations"
      recordId={locationId}
      title={texts.title}
      listPage={{ to: '/settings/locations' }}
      historyTables={settingsHistoryTables}
      duplicateText={texts.duplicate}
      load={() => getLocation(client, locationId)}
      archive={(archived) => archiveLocation(client, locationId, archived)}
      extraTabs={
        location.data?.kind === 'store'
          ? [
              {
                id: 'payments',
                label: messages.storeAccounts.title,
                content: <StoreAccountsForm key={locationId} locationId={locationId} />,
              },
            ]
          : []
      }
    >
      <LocationForm locationId={locationId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
