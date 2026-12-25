import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { CutterForm } from './cutter-form'
import { archiveCutter, getCutter } from './cutter-requests'

const texts = messages.cutter

const cutterHistoryTables: HistoryTables = {
  cutters: {
    added: texts.added,
    removed: texts.removed,
    columns: { name: { label: texts.name }, initials: { label: texts.initials } },
  },
}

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
