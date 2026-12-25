import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import type { NewSupply, SupplyProblems } from './new-supplies'

const texts = messages.supply
const unchosen = { value: '', label: messages.form.choose }

type NewSupplyCardProps = {
  supply: NewSupply
  problems: SupplyProblems
  onChange: (changes: Partial<NewSupply>) => void
  onRemove: () => void
}

export function NewSupplyCard(props: NewSupplyCardProps) {
  const { supply, problems, onChange, onRemove } = props
  const types = useChoices('supply_types')

  return (
    <fieldset className="panel min-w-0 px-5 pb-5">
      <legend className="float-left w-full break-words py-4 font-bold text-lg">
        {messages.buySupply.newSupply.replace('{name}', supply.name)}
      </legend>
      <div className="clear-both grid gap-3 sm:grid-cols-3">
        <FormField
          label={texts.name}
          autoComplete="off"
          value={supply.name}
          error={problems.name}
          onChange={({ target }) => onChange({ name: target.value })}
        />
        <SelectField
          label={texts.type}
          error={problems.supply_type_id}
          choices={[unchosen, ...inUse(types.data, supply.supply_type_id)]}
          value={supply.supply_type_id}
          onChange={({ target }) => onChange({ supply_type_id: target.value })}
        />
        <SelectField
          label={texts.unit}
          error={problems.unit}
          choices={[unchosen, ...toOptions(texts.units)]}
          value={supply.unit}
          onChange={({ target }) => onChange({ unit: target.value as NewSupply['unit'] })}
        />
      </div>
      <Button variant="link" size="inline" className="mt-2" onClick={onRemove}>
        {messages.entryTable.unregister}
      </Button>
    </fieldset>
  )
}
