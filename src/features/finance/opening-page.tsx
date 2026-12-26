import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatRupiah, today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { recordOpenings } from './entry-requests'
import { OpeningFields } from './opening-fields'
import {
  type OpeningInput,
  type OpeningOutput,
  openingRules,
  readBalances,
} from './opening-rules'
import { sumOf } from './use-balances'

const texts = messages.openingBalance

export function OpeningPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="opening_balances"
      page={{ to: '/finance/opening' }}
      listPage={{ to: '/finance' }}
      listTitle={messages.cash.title}
      roles="money"
    >
      {(draftId) => <OpeningForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function OpeningForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm<OpeningInput, OpeningOutput>
      target={{ brandId: brand.id, formName: 'opening_balances', recordId: null }}
      draftId={draftId}
      rules={openingRules}
      labels={{ occurred_on: texts.day, balances: texts.title }}
      load={async () => ({ occurred_on: today(), balances: '' })}
      save={(values, draft) => recordOpenings(client, brand.id, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/finance', replace: true })
      }}
      total={(form) => {
        const typed = Object.values(readBalances(form.watch('balances')))
        return typed.length > 0 ? (
          <>
            <span className="font-semibold">{texts.total}</span>
            <span className="title text-xl">{formatRupiah(sumOf(typed, Number))}</span>
          </>
        ) : null
      }}
    >
      {(form) => <OpeningFields form={form} />}
    </DraftForm>
  )
}
