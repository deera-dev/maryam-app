import { useNavigate, useSearch } from '@tanstack/react-router'
import { useRef } from 'react'
import { Controller } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { recordDefects } from './defect-requests'
import { DefectsField } from './defects-field'
import { FinishingModelPicker } from './finishing-model-picker'
import { finishingStaff } from './finishing-roles'
import { ChosenModel } from './opened-model'
import { defectRules, newDefect } from './typed-defects'

const texts = messages.finishingDefect

export function RecordDefectsPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="finishing_defects"
      page={{ to: '/finishing/defects/new' }}
      listPage={{ to: '/finishing/defects' }}
      listTitle={texts.title}
      roles={finishingStaff}
    >
      {(draftId) => <DefectForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function DefectForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const savedModel = useRef('')
  const { model = '' }: { model?: string } = useSearch({ strict: false })

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'finishing_defects', recordId: null }}
      draftId={draftId}
      rules={defectRules}
      labels={{
        product_model_id: messages.cutting.code,
        defects: texts.title,
        found_on: texts.day,
        note: messages.purchase.noteShort,
      }}
      load={async () => ({
        product_model_id: model,
        defects: JSON.stringify([newDefect()]),
        found_on: today(),
        note: '',
      })}
      save={async ({ defects, ...values }, draft) => {
        await recordDefects(client, { ...values, lines: defects }, draft)
        savedModel.current = values.product_model_id
      }}
      onSaved={() =>
        navigate({
          to: '/finishing/$modelId',
          params: { modelId: savedModel.current },
          replace: true,
        })
      }
    >
      {({ control, register, setValue, watch, formState: { errors } }) => (
        <>
          <Controller
            control={control}
            name="product_model_id"
            render={({ field, fieldState }) => (
              <FinishingModelPicker
                modelId={field.value}
                error={fieldState.error?.message}
                onPick={(modelId) => {
                  if (modelId !== field.value)
                    setValue('defects', JSON.stringify([newDefect()]))
                  field.onChange(modelId)
                }}
              />
            )}
          />
          <ChosenModel modelId={watch('product_model_id')}>
            {(chosen) => (
              <Controller
                control={control}
                name="defects"
                render={({ field, fieldState }) => (
                  <DefectsField
                    model={chosen}
                    value={field.value}
                    error={fieldState.error?.message}
                    onChange={field.onChange}
                  />
                )}
              />
            )}
          </ChosenModel>
          <FormField
            label={texts.day}
            type="date"
            max={today()}
            error={errors.found_on?.message}
            {...register('found_on')}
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
