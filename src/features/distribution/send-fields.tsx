import { Controller, type UseFormReturn } from 'react-hook-form'
import { messages } from '@/shared/messages'
import { inUse } from '@/shared/records/use-choices'
import { useKeptLocations } from '@/shared/stock/use-kept-locations'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { SelectField } from '@/shared/ui/select-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import type { SendInput, SendOutput } from './send-rules'
import { SentModels } from './sent-models'

const texts = messages.delivery
const choose = { value: '', label: messages.form.choose }

type SendFieldsProps = { form: UseFormReturn<SendInput, unknown, SendOutput> }

export function SendFields({ form }: SendFieldsProps) {
  const { register, control, watch, formState } = form
  const kept = useKeptLocations()
  const locations = useStockLocations()
  const origin = watch('from_location_id')

  return (
    <>
      <SelectField
        label={texts.from}
        error={formState.errors.from_location_id?.message}
        choices={[choose, ...kept.choices]}
        hint={kept.hint}
        {...register('from_location_id')}
      />
      <SelectField
        label={texts.to}
        error={formState.errors.to_location_id?.message}
        choices={[
          choose,
          ...inUse(locations.data).filter(({ value }) => value !== origin),
        ]}
        {...register('to_location_id')}
      />
      {origin ? (
        <Controller
          control={control}
          name="pieces"
          render={({ field, fieldState }) => (
            <SentModels
              originId={origin}
              value={field.value}
              error={fieldState.error?.message}
              onChange={field.onChange}
            />
          )}
        />
      ) : (
        <p className="text-muted-foreground">{texts.pickOrigin}</p>
      )}
      <TextAreaField
        label={messages.purchase.note}
        error={formState.errors.note?.message}
        {...register('note')}
      />
    </>
  )
}
