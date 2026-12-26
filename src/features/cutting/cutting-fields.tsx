import { Controller } from 'react-hook-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ChoiceField } from '@/shared/records/choice-field'
import { useChoices } from '@/shared/records/use-choices'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { FabricsField } from './fabrics-field'
import { ModelCodeFields } from './model-code-fields'
import { ResultsField } from './results-field'
import { SpreadsField } from './spreads-field'
import { type CuttingForm, useCuttingPreview } from './use-cutting-preview'

const texts = messages.cutting

export type KnownCut = {
  modelId?: string
  sizeIds?: string[]
  colorwayIds?: string[]
  hasFabric?: boolean
}

type CuttingFieldsProps = { form: CuttingForm; known?: KnownCut | undefined }

export function CuttingFields({ form, known }: CuttingFieldsProps) {
  const { register, control, watch, formState } = form
  const { errors } = formState
  const cutters = useChoices('cutters')
  const hasCutters = cutters.data?.some(({ archived_at }) => archived_at === null)
  const preview = useCuttingPreview(form, known?.modelId)
  const mainFabricId = known?.colorwayIds ? watch('main_fabric_id') : preview.fabric_id

  return (
    <>
      {known ? null : (
        <ChoiceField
          table="cutters"
          label={messages.cutter.title}
          {...(cutters.data && !hasCutters ? { hint: texts.noCutters } : {})}
          control={control}
          name="cutter_id"
        />
      )}
      <FormField
        label={texts.date}
        type="date"
        max={today()}
        error={errors.cut_on?.message}
        {...register('cut_on')}
      />
      {known?.hasFabric === false ? null : (
        <Controller
          control={control}
          name="fabrics"
          render={({ field, fieldState }) => (
            <FabricsField
              value={field.value}
              error={fieldState.error?.message}
              preview={preview}
              onChange={field.onChange}
            />
          )}
        />
      )}
      {mainFabricId ? (
        <>
          <Controller
            control={control}
            name="results"
            render={({ field, fieldState }) => (
              <ResultsField
                fabrics={watch('fabrics')}
                mainFabricId={mainFabricId}
                sizeIds={known?.sizeIds}
                colorwayIds={known?.colorwayIds}
                value={field.value}
                error={fieldState.error?.message}
                onChange={field.onChange}
              />
            )}
          />
          {known ? null : <ModelCodeFields form={form} preview={preview} />}
        </>
      ) : null}
      <SpreadsField form={form} />
      <TextAreaField
        label={messages.purchase.note}
        error={errors.note?.message}
        {...register('note')}
      />
    </>
  )
}
