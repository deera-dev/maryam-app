import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import type { FabricProblems, NewFabric } from './new-fabrics'

const texts = messages.fabric

type NewFabricCardProps = {
  title: string
  fabric: NewFabric
  problems: FabricProblems
  asksSupplier?: boolean
  onChange: (changes: Partial<NewFabric>) => void
  onRemove: () => void
}

export function NewFabricCard(props: NewFabricCardProps) {
  const { title, fabric, problems, onChange, onRemove } = props
  const types = useChoices('fabric_types')
  const suppliers = useChoices('suppliers')
  const field = (name: 'name' | 'vendor_code' | 'short_code') => ({
    value: fabric[name],
    error: problems[name],
    autoComplete: 'off',
    onChange: ({ target }: { target: HTMLInputElement }) =>
      onChange({ [name]: target.value }),
  })

  return (
    <fieldset className="panel min-w-0 px-5 pb-5">
      <legend className="float-left w-full break-words py-4 font-bold text-lg">
        {title}
      </legend>
      <div className="clear-both grid gap-3 sm:grid-cols-2">
        <FormField label={texts.name} {...field('name')} />
        <SelectField
          label={texts.type}
          error={problems.fabric_type_id}
          choices={[
            { value: '', label: messages.form.choose },
            ...inUse(types.data, fabric.fabric_type_id),
          ]}
          value={fabric.fabric_type_id}
          onChange={({ target }) => onChange({ fabric_type_id: target.value })}
        />
        <FormField
          label={texts.shortCode}
          hint={texts.shortCodeHint}
          {...field('short_code')}
          maxLength={3}
          className="uppercase"
          onChange={({ target }) => onChange({ short_code: target.value.toUpperCase() })}
        />
        <SelectField
          label={texts.unit}
          choices={toOptions(texts.units)}
          value={fabric.unit}
          onChange={({ target }) => onChange({ unit: target.value as NewFabric['unit'] })}
        />
        <FormField
          label={texts.vendorCode}
          hint={texts.vendorCodeHint}
          {...field('vendor_code')}
        />
        {props.asksSupplier ? (
          <SelectField
            label={messages.openingMaterial.supplier}
            choices={[
              { value: '', label: messages.openingMaterial.unknownSupplier },
              ...inUse(suppliers.data, fabric.supplier_id),
            ]}
            value={fabric.supplier_id}
            onChange={({ target }) => onChange({ supplier_id: target.value })}
          />
        ) : null}
      </div>
      <Button variant="link" size="inline" className="mt-2" onClick={onRemove}>
        {messages.entryTable.unregister}
      </Button>
    </fieldset>
  )
}
