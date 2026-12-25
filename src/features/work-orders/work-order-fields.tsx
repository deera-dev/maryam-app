import { useEffect } from 'react'
import { Controller } from 'react-hook-form'
import { FabricPicker } from '@/shared/fabrics/fabric-picker'
import { messages } from '@/shared/messages'
import { ChoiceField } from '@/shared/records/choice-field'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { useSizes } from '@/shared/records/use-sizes'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { FormField } from '@/shared/ui/form-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { CombinationsField } from './combinations-field'
import { PatternField } from './pattern-field'
import { SamplePhotoField } from './sample-photo-field'
import { useFabricName } from './use-fabric-name'
import { WorkOrderCode } from './work-order-code'
import type { WorkOrderFields as Fields } from './work-order-form'
import { readIds } from './work-order-rules'

const texts = messages.workOrder
const samples = (['same', 'changed'] as const).map((value) => ({
  value,
  label: texts.samples[value],
}))

type WorkOrderFieldsProps = { form: Fields; orderId: string }

export function WorkOrderFields({ form, orderId }: WorkOrderFieldsProps) {
  const { control, register, watch, getValues, setValue, formState } = form
  const { errors } = formState
  const cutters = useChoices('cutters')
  const sizes = useSizes()
  const mainFabric = useFabricName(watch('main_fabric_id'))
  const [onlyCutter, ...otherCutters] = inUse(cutters.data)
  const single = otherCutters.length === 0 ? onlyCutter?.value : undefined

  useEffect(() => {
    if (single && !getValues('cutter_id')) setValue('cutter_id', single)
  }, [single, getValues, setValue])

  return (
    <>
      <ChoiceField
        table="cutters"
        label={messages.cutter.title}
        {...(cutters.data && !onlyCutter ? { hint: messages.cutting.noCutters } : {})}
        control={control}
        name="cutter_id"
      />
      <Controller
        control={control}
        name="main_fabric_id"
        render={({ field, fieldState }) => (
          <FabricPicker
            label={messages.cutting.mainFabric}
            chosen={mainFabric}
            error={fieldState.error?.message}
            onPick={field.onChange}
          />
        )}
      />
      <Controller
        control={control}
        name="combination_fabric_ids"
        render={({ field }) => (
          <CombinationsField
            value={field.value}
            mainFabricId={watch('main_fabric_id')}
            onChange={field.onChange}
          />
        )}
      />
      <WorkOrderCode form={form} orderId={orderId} />
      <Controller
        control={control}
        name="size_ids"
        render={({ field, fieldState }) => (
          <div className="flex flex-col gap-2">
            <ChoiceChips
              label={messages.size.title}
              options={(sizes.data ?? []).map(({ id, name }) => ({
                value: id,
                label: name,
              }))}
              chosen={readIds(field.value)}
              onChange={(ids) => field.onChange(JSON.stringify(ids))}
            />
            {fieldState.error ? (
              <p role="alert" className="text-destructive">
                {fieldState.error.message}
              </p>
            ) : null}
          </div>
        )}
      />
      <PatternField error={errors.pattern_code?.message} {...register('pattern_code')} />
      <SwitchField label={texts.sample} choices={samples} {...register('sample')} />
      {watch('sample') === 'changed' ? (
        <TextAreaField
          label={texts.changeNote}
          error={errors.change_note?.message}
          {...register('change_note')}
        />
      ) : null}
      <Controller
        control={control}
        name="photo_path"
        render={({ field }) => (
          <SamplePhotoField
            orderId={orderId}
            path={field.value || null}
            onChange={(path) => field.onChange(path ?? '')}
          />
        )}
      />
      <TextAreaField
        label={texts.noteField}
        error={errors.note?.message}
        {...register('note')}
      />
      <FormField
        label={texts.date}
        type="date"
        error={errors.ordered_on?.message}
        {...register('ordered_on')}
      />
    </>
  )
}
