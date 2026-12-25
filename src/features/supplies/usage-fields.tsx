import { Controller, type UseFormReturn } from 'react-hook-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { ModelPicker } from '@/shared/product-models/model-picker'
import { SupplyPicker } from '@/shared/supplies/supply-picker'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { readUsedSupplies, type UsageInput, type UsageOutput } from './used-supplies'
import { UsedSupplyField } from './used-supply-field'

const texts = messages.supplyUsage

type UsageFieldsProps = { form: UseFormReturn<UsageInput, unknown, UsageOutput> }

export function UsageFields({ form }: UsageFieldsProps) {
  const { register, control, formState } = form
  const { errors } = formState

  return (
    <>
      <Controller
        control={control}
        name="product_model_id"
        render={({ field, fieldState }) => (
          <ModelPicker
            modelId={field.value}
            error={fieldState.error?.message}
            onPick={field.onChange}
          />
        )}
      />
      <Controller
        control={control}
        name="usages"
        render={({ field, fieldState }) => (
          <SuppliesField
            value={field.value}
            error={fieldState.error?.message}
            onChange={field.onChange}
          />
        )}
      />
      <FormField
        label={texts.date}
        type="date"
        max={today()}
        error={errors.used_on?.message}
        {...register('used_on')}
      />
      <TextAreaField
        label={messages.purchase.note}
        error={errors.note?.message}
        {...register('note')}
      />
    </>
  )
}

type SuppliesFieldProps = {
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

function SuppliesField({ value, error, onChange }: SuppliesFieldProps) {
  const supplies = readUsedSupplies(value)
  const write = (next: typeof supplies) => onChange(JSON.stringify(next))

  function toggle(supplyId: string) {
    const others = supplies.filter(({ supply_id }) => supply_id !== supplyId)
    if (others.length < supplies.length) return write(others)
    write([...supplies, { id: crypto.randomUUID(), supply_id: supplyId, quantity: '' }])
  }

  return (
    <>
      {supplies.map((used) => (
        <UsedSupplyField
          key={used.id}
          used={used}
          onChange={(quantity) =>
            write(
              supplies.map((other) => (other === used ? { ...used, quantity } : other)),
            )
          }
          onRemove={() => write(supplies.filter((other) => other !== used))}
        />
      ))}
      <SupplyPicker
        label={supplies.length === 0 ? texts.supplies : texts.addSupply}
        chosen={null}
        error={error}
        picked={supplies.map(({ supply_id }) => supply_id)}
        onPick={toggle}
      />
    </>
  )
}
