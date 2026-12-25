import { Link } from '@tanstack/react-router'
import { Controller, type UseFormReturn } from 'react-hook-form'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { inUse } from '@/shared/records/use-choices'
import { StockModelPicker } from '@/shared/stock/stock-model-picker'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { Button } from '@/shared/ui/button'
import { SelectField } from '@/shared/ui/select-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { OpeningPieces } from './opening-pieces'
import type { OpeningInput, OpeningOutput } from './opening-rules'

const texts = messages.openingStock

type OpeningFieldsProps = { form: UseFormReturn<OpeningInput, unknown, OpeningOutput> }

export function OpeningFields({ form }: OpeningFieldsProps) {
  const { register, control, watch, setValue, formState } = form
  const { brand } = useCurrentStaff()
  const locations = useStockLocations()
  const modelId = watch('product_model_id')

  function pickModel(id: string) {
    if (id === modelId) return
    setValue('product_model_id', id, { shouldValidate: true })
    setValue('pieces', '{}')
  }

  return (
    <>
      <SelectField
        label={messages.location.title}
        error={formState.errors.location_id?.message}
        choices={[{ value: '', label: messages.form.choose }, ...inUse(locations.data)]}
        {...register('location_id')}
      />
      <StockModelPicker
        modelId={modelId}
        error={formState.errors.product_model_id?.message}
        onPick={pickModel}
      />
      {managesBrand(brand) ? (
        <Button asChild variant="link" size="inline" className="self-start">
          <Link to="/stock/past-models/new">{texts.newModel}</Link>
        </Button>
      ) : null}
      {modelId ? (
        <Controller
          control={control}
          name="pieces"
          render={({ field, fieldState }) => (
            <OpeningPieces
              modelId={modelId}
              value={field.value}
              error={fieldState.error?.message}
              onChange={field.onChange}
            />
          )}
        />
      ) : null}
      <TextAreaField
        label={messages.purchase.note}
        error={formState.errors.note?.message}
        {...register('note')}
      />
    </>
  )
}
