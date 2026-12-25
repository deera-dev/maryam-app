import { Controller, type UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { ChoiceField } from '@/shared/records/choice-field'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { ColorwaysField } from './colorways-field'
import { suggestShortCode } from './fabric-requests'
import type { FabricInput, FabricOutput } from './fabric-rules'

const texts = messages.fabric

type FabricFieldsProps = { form: UseFormReturn<FabricInput, unknown, FabricOutput> }

export function FabricFields({ form }: FabricFieldsProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { register, control, getValues, setValue, formState } = form
  const { errors } = formState

  async function fillShortCode() {
    if (getValues('short_code')) return
    const code = await suggestShortCode(client, brand.id, getValues('name')).catch(
      () => null,
    )
    if (code && !getValues('short_code')) setValue('short_code', code)
  }

  return (
    <>
      <FormField
        label={texts.name}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name', { onBlur: fillShortCode })}
      />
      <FormField
        label={texts.shortCode}
        hint={texts.shortCodeHint}
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={3}
        className="uppercase"
        error={errors.short_code?.message}
        {...register('short_code')}
      />
      <ChoiceField
        table="suppliers"
        label={texts.supplier}
        control={control}
        name="supplier_id"
      />
      <FormField
        label={texts.vendorCode}
        hint={texts.vendorCodeHint}
        autoComplete="off"
        error={errors.vendor_code?.message}
        {...register('vendor_code')}
      />
      <ChoiceField
        table="fabric_types"
        label={texts.type}
        control={control}
        name="fabric_type_id"
      />
      <SelectField
        label={texts.unit}
        choices={toOptions(texts.units)}
        {...register('unit')}
      />
      <Controller
        control={control}
        name="colorways"
        render={({ field, fieldState }) => (
          <ColorwaysField
            value={field.value}
            error={fieldState.error?.message}
            onChange={field.onChange}
          />
        )}
      />
    </>
  )
}
