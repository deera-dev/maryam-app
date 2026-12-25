import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { loadWorker } from './load-worker'
import { WorkerFields } from './worker-fields'
import { saveWorker } from './worker-requests'
import { readKinds, workerRules } from './worker-rules'

const texts = messages.worker

const labels = {
  code: texts.code,
  name: texts.name,
  kinds: texts.kind,
  phone: texts.phone,
  account_kind: texts.account,
  provider: texts.provider,
  account_number: texts.accountNumber,
  account_holder: texts.accountHolder,
  note: texts.noteShort,
}

type WorkerFormProps = {
  workerId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function WorkerForm({ workerId, draftId, onSaved }: WorkerFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'worker', recordId: workerId }}
      draftId={draftId}
      rules={workerRules}
      labels={labels}
      describe={{
        kinds: (kinds) =>
          readKinds(kinds)
            .map((kind) => texts.kinds[kind])
            .join(', '),
        account_kind: (kind) =>
          texts.accountKinds[kind as keyof typeof texts.accountKinds] ?? texts.noAccount,
      }}
      duplicate={{ field: 'code', message: texts.duplicate }}
      load={() => loadWorker(client, workerId)}
      save={(values, draft) =>
        saveWorker(
          client,
          { brand_id: brand.id, worker_id: workerId ?? crypto.randomUUID() },
          values,
          draft,
        )
      }
      onSaved={onSaved}
    >
      {(form) => <WorkerFields form={form} workerId={workerId} />}
    </DraftForm>
  )
}
