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
import { type AdvanceInput, type AdvanceOutput, advanceRules } from './advance-rules'
import { SalaryOnly } from './salary-only'

const texts = messages.staffAdvance
const shared = messages.cashAdvance

const labels = {
  staff_id: messages.staff.title,
  kind: shared.kind,
  amount: shared.amount,
  occurred_on: shared.day,
  cash_account_id: messages.purchase.cashAccount,
  note: messages.purchase.noteShort,
}

export function NewStaffAdvancePage() {
  return (
    <SalaryOnly title={texts.add}>
      <NewRecordPage
        title={texts.add}
        formName="staff_cash_advance"
        page={{ to: '/staff-advances/new' }}
        listPage={{ to: '/staff-advances' }}
        listTitle={texts.title}
        roles={['finance']}
      >
        {(draftId) => <AdvanceForm draftId={draftId} />}
      </NewRecordPage>
    </SalaryOnly>
  )
}

function AdvanceForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const findOnlyChoice = useOnlyChoice()
  const { staff = '' }: { staff?: string } = useSearch({ strict: false })

  return (
    <DraftForm<AdvanceInput, AdvanceOutput>
      target={{ brandId: brand.id, formName: 'staff_cash_advance', recordId: null }}
      draftId={draftId}
      rules={advanceRules}
      labels={labels}
      load={async () => ({
        staff_id: staff,
        kind: 'advance',
        amount: '',
        occurred_on: today(),
        cash_account_id: await findOnlyChoice('cash_accounts'),
        note: '',
      })}
      save={(values, draft) => recordAdvance(client, brand.id, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/staff-advances', replace: true })
      }}
    >
      {(form) => <AdvanceFields form={form} />}
    </DraftForm>
  )
}
