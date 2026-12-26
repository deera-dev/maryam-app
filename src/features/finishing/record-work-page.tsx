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
import { FinishingModelPicker } from './finishing-model-picker'
import { finishingStaff } from './finishing-roles'
import { ChosenModel } from './opened-model'
import { workRules } from './typed-work'
import { WorkField } from './work-field'
import { recordWork } from './work-requests'

const texts = messages.finishingWork

export function RecordWorkPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="finishing_work"
      page={{ to: '/finishing/work/new' }}
      listPage={{ to: '/finishing/work' }}
      listTitle={texts.title}
      roles={finishingStaff}
    >
      {(draftId) => <WorkForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function WorkForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const savedModel = useRef('')
  const { model = '' }: { model?: string } = useSearch({ strict: false })

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'finishing_work', recordId: null }}
      draftId={draftId}
      rules={workRules}
      labels={{
        product_model_id: messages.cutting.code,
        lines: texts.task,
        worked_on: texts.day,
        note: messages.purchase.noteShort,
      }}
      load={async () => ({
        product_model_id: model,
        lines: '[]',
        worked_on: today(),
        note: '',
      })}
      save={async (values, draft) => {
        await recordWork(client, values, draft)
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
                searchesAll
                error={fieldState.error?.message}
                onPick={(modelId) => {
                  if (modelId !== field.value) setValue('lines', '[]')
                  field.onChange(modelId)
                }}
              />
            )}
          />
          <ChosenModel modelId={watch('product_model_id')}>
            {(chosen) => (
              <Controller
                control={control}
                name="lines"
                render={({ field, fieldState }) => (
                  <WorkField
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
            error={errors.worked_on?.message}
            {...register('worked_on')}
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
