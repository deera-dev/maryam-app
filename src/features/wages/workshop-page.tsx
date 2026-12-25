import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RateDays } from './rate-days'
import { RatesForm } from './rates-form'
import { workshopHistoryTables } from './wage-history'
import { WorkshopForm } from './workshop-form'
import { archiveWorkshop, getWorkshop } from './workshop-requests'

const texts = messages.workshop

export function WorkshopPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { workshopId = '' } = useParams({ strict: false })
  const owner = { brandId: brand.id, workshopId }

  return (
    <RecordPage
      key={workshopId}
      table="sewing_workshops"
      recordId={workshopId}
      title={texts.title}
      listPage={{ to: '/settings/workshops' }}
      historyTables={workshopHistoryTables}
      duplicateText={texts.duplicate}
      load={() => getWorkshop(client, workshopId)}
      archive={(archived) => archiveWorkshop(client, workshopId, archived)}
      extraTabs={[
        {
          id: 'prices',
          label: texts.prices,
          content: (
            <div className="flex flex-col gap-6">
              <RateDays owner={owner} />
              <RatesForm owner={owner} />
            </div>
          ),
        },
      ]}
    >
      <WorkshopForm workshopId={workshopId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
