import { useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { RecordPage } from '@/shared/records/record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { WorkerAccount } from './worker-account'
import { WorkerForm } from './worker-form'
import { workerHistoryTables } from './worker-history'
import { archiveWorker, getWorker } from './worker-requests'
import { workerEditors, workerReaders } from './worker-roles'

const texts = messages.worker

export function WorkerPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { workerId = '' } = useParams({ strict: false })
  const canEdit = holdsRole(brand, workerEditors)
  const account = {
    id: 'account',
    label: texts.account,
    content: <WorkerAccount workerId={workerId} />,
  }

  return (
    <RecordPage
      key={workerId}
      table="workers"
      recordId={workerId}
      title={texts.title}
      listPage={{ to: '/workers' }}
      roles={workerReaders}
      historyTables={workerHistoryTables}
      duplicateText={texts.duplicateRestore}
      load={() => getWorker(client, workerId)}
      archive={(archived) => archiveWorker(client, workerId, archived)}
      canEdit={canEdit}
      extraTabs={canEdit ? [] : [account]}
    >
      <WorkerForm workerId={workerId} onSaved={() => refreshRecords(queryClient)} />
    </RecordPage>
  )
}
