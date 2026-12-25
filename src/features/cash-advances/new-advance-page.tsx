import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { useOnlyChoice } from '@/shared/records/use-choices'
import { AdvanceFields } from './advance-fields'
import { recordAdvance } from './advance-requests'
import { advanceStaff } from './advance-roles'
import { type AdvanceInput, type AdvanceOutput, advanceRules } from './advance-rules'

const texts = messages.cashAdvance

const labels = {
  worker_id: messages.workerPicker.label,
  kind: texts.kind,
  amount: texts.amount,
  occurred_on: texts.day,
  handover: texts.handover,
  cash_account_id: messages.purchase.cashAccount,
  note: messages.purchase.noteShort,
}

export function NewAdvancePage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="cash_advance"
      page={{ to: '/cash-advances/new' }}
      listPage={{ to: '/cash-advances' }}
      listTitle={texts.title}
      roles={advanceStaff}
    >
      {(draftId) => <AdvanceForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function AdvanceForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const findOnlyChoice = useOnlyChoice()
  const { worker = '' }: { worker?: string } = useSearch({ strict: false })

  return (
    <DraftForm<AdvanceInput, AdvanceOutput>
      target={{ brandId: brand.id, formName: 'cash_advance', recordId: null }}
      draftId={draftId}
      rules={advanceRules}
      labels={labels}
      load={async () => ({
        worker_id: worker,
        kind: 'advance',
        amount: '',
        occurred_on: today(),
        handover: 'with_wage',
        cash_account_id: await findOnlyChoice('cash_accounts'),
        note: '',
      })}
      save={(values, draft) => recordAdvance(client, brand.id, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/cash-advances', replace: true })
      }}
    >
      {(form) => <AdvanceFields form={form} />}
    </DraftForm>
  )
}
