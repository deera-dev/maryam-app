import type { UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { ChoiceField } from '@/shared/records/choice-field'
import { nameOf, useChoices } from '@/shared/records/use-choices'
import { getSupply } from '@/shared/supplies/supply-queries'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { saveSupply } from './supply-requests'
import { type SupplyInput, type SupplyOutput, supplyRules } from './supply-rules'

const texts = messages.supply

const labels = {
  name: texts.name,
  code: texts.code,
  supply_type_id: texts.type,
  unit: texts.unit,
  minimum_quantity: texts.minimum,
}

const duplicates = [
  {
    field: 'code' as const,
    message: texts.duplicateCode,
    constraint: 'supplies_code_key',
  },
  { field: 'name' as const, message: texts.duplicate },
]

type SupplyFormProps = {
  supplyId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function SupplyForm({ supplyId, draftId, onSaved }: SupplyFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const types = useChoices('supply_types')

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'supply', recordId: supplyId }}
      draftId={draftId}
      rules={supplyRules}
      labels={labels}
      describe={{
        supply_type_id: (id) => nameOf(types.data, id),
        unit: (unit) => texts.units[unit as keyof typeof texts.units],
      }}
      duplicate={duplicates}
      load={async (): Promise<SupplyInput> => {
        const supply = supplyId ? await getSupply(client, supplyId) : null
        return {
          name: supply?.name ?? '',
          code: supply?.code ?? '',
          supply_type_id: supply?.supply_type_id ?? '',
          unit: supply?.unit ?? 'roll',
          minimum_quantity: String(supply?.minimum_quantity ?? '').replace('.', ','),
        }
      }}
      save={(values, draft) =>
        saveSupply(
          client,
          { brand_id: brand.id, supply_id: supplyId ?? crypto.randomUUID() },
          values,
          draft,
        )
      }
      onSaved={onSaved}
    >
      {(form) => <SupplyFields form={form} />}
    </DraftForm>
  )
}

function SupplyFields(props: {
  form: UseFormReturn<SupplyInput, unknown, SupplyOutput>
}) {
  const { register, control, formState } = props.form
  const { errors } = formState
  return (
    <>
      <FormField
        label={texts.name}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name')}
      />
      <ChoiceField
        table="supply_types"
        label={texts.type}
        control={control}
        name="supply_type_id"
      />
      <SelectField
        label={texts.unit}
        choices={toOptions(texts.units)}
        {...register('unit')}
      />
      <FormField
        label={texts.minimum}
        hint={texts.minimumHint}
        inputMode="decimal"
        autoComplete="off"
        error={errors.minimum_quantity?.message}
        {...register('minimum_quantity')}
      />
      <FormField
        label={texts.code}
        autoComplete="off"
        error={errors.code?.message}
        {...register('code')}
      />
    </>
  )
}
