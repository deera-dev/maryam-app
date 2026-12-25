import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { archiveSize, getSize } from './master-requests'
import { settingsHistoryTables } from './settings-history'
import { SizeForm } from './size-form'

const texts = messages.size

export function SizePage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { sizeId = '' } = useParams({ strict: false })

  return (
    <RecordPage
      key={sizeId}
      table="sizes"
      recordId={sizeId}
      title={texts.title}
      listPage={{ to: '/settings/sizes' }}
      historyTables={settingsHistoryTables}
      duplicateText={texts.duplicate}
      load={() => getSize(client, sizeId)}
      archive={(archived) => archiveSize(client, sizeId, archived)}
    >
      <SizeForm sizeId={sizeId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
