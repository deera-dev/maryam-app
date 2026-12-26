import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { CutterForm } from './cutter-form'
import { cutterHistoryTables } from './cutter-history'
import { archiveCutter, getCutter } from './cutter-requests'

const texts = messages.cutter

export function CutterPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { cutterId = '' } = useParams({ strict: false })

  return (
    <RecordPage
      key={cutterId}
      table="cutters"
      recordId={cutterId}
      title={texts.title}
      listPage={{ to: '/settings/cutters' }}
      historyTables={cutterHistoryTables}
      duplicateText={texts.duplicate}
      load={() => getCutter(client, cutterId)}
      archive={(archived) => archiveCutter(client, cutterId, archived)}
    >
      <CutterForm cutterId={cutterId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
