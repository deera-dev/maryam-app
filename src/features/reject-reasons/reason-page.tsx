import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { ReasonForm } from './reason-form'
import { archiveRejectReason, getRejectReason } from './reason-requests'

const texts = messages.rejectReason

const historyTables: HistoryTables = {
  reject_reasons: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      name: { label: texts.name },
      is_sewing_fault: { label: texts.causes.sewing },
    },
  },
}

export function ReasonPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { reasonId = '' } = useParams({ strict: false })

  return (
    <RecordPage
      key={reasonId}
      table="reject_reasons"
      recordId={reasonId}
      title={texts.title}
      listPage={{ to: '/settings/reject-reasons' }}
      historyTables={historyTables}
      duplicateText={texts.duplicate}
      load={() => getRejectReason(client, reasonId)}
      archive={(archived) => archiveRejectReason(client, reasonId, archived)}
    >
      <ReasonForm reasonId={reasonId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
