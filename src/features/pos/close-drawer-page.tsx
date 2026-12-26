import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useCallback, useRef, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { ClosingFields } from './closing-fields'
import { closeDrawer } from './closing-requests'
import { closingRules } from './closing-rules'
import { saleStaff } from './sale-roles'
import { SellingStores, type Stores } from './selling-stores'

const texts = messages.cashClosing

const labels = {
  location_id: messages.sale.store,
  counted: texts.counted,
  note: texts.noteShort,
}

export function CloseDrawerPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="cash_closing"
      page={{ to: '/cash-closings/new' }}
      listPage={{ to: '/cash-closings' }}
      listTitle={texts.history}
      roles={saleStaff}
    >
      {(draftId) => (
        <SellingStores>
          {(stores) => <ClosingForm draftId={draftId} stores={stores} />}
        </SellingStores>
      )}
    </NewRecordPage>
  )
}

type ClosingFormProps = { draftId: string | undefined; stores: Stores }

function ClosingForm({ draftId, stores }: ClosingFormProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [closingId] = useState(() => crypto.randomUUID())
  const recorded = useRef<number | null>(null)
  const [rules] = useState(() => closingRules(() => recorded.current))
  const keepRecorded = useCallback((amount: number | null) => {
    recorded.current = amount
  }, [])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'cash_closing', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={labels}
      load={async () => ({ location_id: stores.likelyStore, counted: '', note: '' })}
      save={async (closing, draft) => {
        try {
          await closeDrawer(
            client,
            { cash_closing_id: closingId, brand_id: brand.id, ...closing },
            draft,
          )
        } catch (error) {
          await queryClient.invalidateQueries({ queryKey: ['sales', 'drawer'] })
          throw error
        }
        stores.keepStore(closing.location_id)
      }}
      onSaved={() =>
        navigate({
          to: '/cash-closings/$closingId',
          params: { closingId },
          replace: true,
        })
      }
    >
      {(form) => (
        <ClosingFields form={form} stores={stores.choices} onRecorded={keepRecorded} />
      )}
    </DraftForm>
  )
}
