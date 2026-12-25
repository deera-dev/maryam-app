import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { z } from 'zod'
import { type AppClient, useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm, type DraftKey } from '@/shared/drafts/draft-form'
import { requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ChoiceField } from '@/shared/records/choice-field'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'

const texts = messages.pastModel

const labels = {
  cutter_id: messages.cutter.title,
  sequence_number: texts.number,
  main_fabric_id: messages.cutting.mainFabric,
  cut_on: messages.cutting.date,
  note: messages.purchase.noteShort,
}

const pastModelRules = z.object({
  cutter_id: requiredChoice,
  sequence_number: z
    .string()
    .trim()
    .regex(/^0*[1-9]\d{0,4}$/, texts.checkNumber)
    .transform(Number),
  main_fabric_id: requiredChoice,
  cut_on: z
    .string()
    .refine((day) => day !== '' && day <= today(), messages.cutting.checkDate),
  note: z.string().trim().max(500, messages.check.tooLong),
})

export function NewPastModelPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="past_model"
      page={{ to: '/stock/past-models/new' }}
      listPage={{ to: '/stock/openings/new' }}
      listTitle={messages.openingStock.add}
    >
      {(draftId) => <PastModelForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function PastModelForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [modelId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'past_model', recordId: null }}
      draftId={draftId}
      rules={pastModelRules}
      labels={labels}
      duplicate={{ field: 'sequence_number', message: texts.duplicate }}
      load={async () => ({
        cutter_id: '',
        sequence_number: '',
        main_fabric_id: '',
        cut_on: '',
        note: '',
      })}
      save={(values, draft) =>
        recordPastModel(
          client,
          { brand_id: brand.id, product_model_id: modelId },
          values,
          draft,
        )
      }
      onSaved={() =>
        navigate({ to: '/stock/openings/new', search: { model: modelId }, replace: true })
      }
    >
      {({ control, register, formState: { errors } }) => (
        <>
          <p>{texts.body}</p>
          <ChoiceField
            table="cutters"
            label={messages.cutter.title}
            control={control}
            name="cutter_id"
          />
          <FormField
            label={texts.number}
            hint={texts.numberHint}
            inputMode="numeric"
            autoComplete="off"
            error={errors.sequence_number?.message}
            {...register('sequence_number')}
          />
          <ChoiceField
            table="fabrics"
            label={messages.cutting.mainFabric}
            hint={texts.fabricHint}
            control={control}
            name="main_fabric_id"
          />
          <FormField
            label={messages.cutting.date}
            hint={texts.dateHint}
            type="date"
            max={today()}
            error={errors.cut_on?.message}
            {...register('cut_on')}
          />
          <TextAreaField
            label={messages.purchase.note}
            error={errors.note?.message}
            {...register('note')}
          />
        </>
      )}
    </DraftForm>
  )
}

async function recordPastModel(
  client: AppClient,
  ids: { brand_id: string; product_model_id: string },
  values: z.output<typeof pastModelRules>,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_past_model', { ...ids, ...values, ...draft })
  if (error) throw error
}
