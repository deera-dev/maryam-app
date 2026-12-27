import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RetryMessage } from '@/shared/retry-message'
import { workerEditors } from '../worker-roles'
import { buildWorkers, type KnownWorkers } from './sheet-columns'
import { readWorkers } from './sheet-rows'
import { WorkerSheetFields } from './worker-sheet-fields'
import { getWorkerSheet, saveWorkerSheet } from './worker-sheet-requests'
import { workerSheetRules } from './worker-sheet-rules'

const texts = messages.workerSheet

export function WorkerSheetPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="worker_sheet"
      page={{ to: '/workers/fill' }}
      listPage={{ to: '/workers' }}
      listTitle={messages.worker.title}
      roles={workerEditors}
    >
      {(draftId) => <OpenWorkerSheet draftId={draftId} />}
    </NewRecordPage>
  )
}

type OpenWorkerSheetProps = { draftId: string | undefined }

function OpenWorkerSheet({ draftId }: OpenWorkerSheetProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const sheet = useQuery({
    queryKey: ['workers', 'sheet', brand.id],
    queryFn: () => getWorkerSheet(client, brand.id),
  })
  const workers = useMemo(() => sheet.data && buildWorkers(sheet.data), [sheet.data])

  if (!workers) {
    return sheet.isError ? (
      <RetryMessage error={sheet.error} onRetry={() => sheet.refetch()} />
    ) : (
      <Loading />
    )
  }
  return <WorkerSheetForm draftId={draftId} workers={workers} />
}

type WorkerSheetFormProps = OpenWorkerSheetProps & { workers: KnownWorkers }

function WorkerSheetForm({ draftId, workers }: WorkerSheetFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const rules = useMemo(() => workerSheetRules(workers), [workers])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'worker_sheet', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={{ rows: texts.table }}
      isWide
      load={async () => ({ rows: '' })}
      save={({ entered }, draft) => saveWorkerSheet(client, brand.id, entered, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/workers' })
      }}
      total={(form) => (
        <span className="title break-words text-2xl">
          {texts.count.replace(
            '{amount}',
            String(readWorkers(form.watch('rows'), workers).entered.length),
          )}
        </span>
      )}
    >
      {(form) => <WorkerSheetFields form={form} workers={workers} />}
    </DraftForm>
  )
}
