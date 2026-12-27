import { type LengthUnit, lengthChoices } from '@/shared/fabrics/fabric-length'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import type { UsedFabric } from './used-fabrics'

const texts = messages.fabricLength

type LengthFieldsProps = {
  used: UsedFabric
  isPanel: boolean
  onChange: (used: UsedFabric) => void
}

export function LengthFields({ used, isPanel, onChange }: LengthFieldsProps) {
  function shareAmong(for_pieces: string) {
    const automatic = Object.entries(used.colorways).map(([id, colorway]) => [
      id,
      { ...colorway, lots: null },
    ])
    onChange({
      ...used,
      for_pieces,
      ...(for_pieces ? { colorways: Object.fromEntries(automatic) } : {}),
    })
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {isPanel ? null : (
        <SelectField
          label={messages.receiveFabric.unit}
          choices={lengthChoices}
          value={used.unit}
          onChange={({ target }) =>
            onChange({ ...used, unit: target.value as LengthUnit })
          }
        />
      )}
      <FormField
        label={texts.forPieces}
        hint={texts.forPiecesHint}
        inputMode="numeric"
        autoComplete="off"
        value={used.for_pieces}
        onChange={({ target }) => shareAmong(target.value.replace(/\D/g, '').slice(0, 6))}
      />
    </div>
  )
}
