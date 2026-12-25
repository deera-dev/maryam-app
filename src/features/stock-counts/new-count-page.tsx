import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { locationKeepers } from '@/shared/stock/stock-roles'
import { useKeptLocations } from '@/shared/stock/use-kept-locations'
import { SelectField } from '@/shared/ui/select-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { startStockCount } from './count-requests'

const texts = messages.stockCount

const rules = z.object({
  location_id: requiredChoice,
  note: z.string().trim().max(500, messages.check.tooLong),
})

export function NewCountPage() {
  return (
    <NewRecordPage
      title={texts.start}
      formName="stock_count"
      page={{ to: '/stock/counts/new' }}
      listPage={{ to: '/stock/counts' }}
      listTitle={texts.title}
      roles={locationKeepers}
    >
      {(draftId) => <NewCountForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function NewCountForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const locations = useKeptLocations()
  const [countId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'stock_count', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={{
        location_id: messages.location.title,
        note: messages.purchase.noteShort,
      }}
      duplicate={{ field: 'location_id', message: texts.duplicate }}
      load={async () => ({ location_id: '', note: '' })}
      save={(values, draft) =>
        startStockCount(
          client,
          { brand_id: brand.id, stock_count_id: countId, ...values },
          draft,
        )
      }
      onSaved={() =>
        navigate({ to: '/stock/counts/$countId', params: { countId }, replace: true })
      }
    >
      {({ register, formState }) => (
        <>
          <p>{texts.startHint}</p>
          <SelectField
            label={messages.location.title}
            error={formState.errors.location_id?.message}
            choices={[{ value: '', label: messages.form.choose }, ...locations.choices]}
            hint={locations.hint}
            {...register('location_id')}
          />
          <TextAreaField
            label={messages.purchase.note}
            error={formState.errors.note?.message}
            {...register('note')}
          />
        </>
      )}
    </DraftForm>
  )
}
