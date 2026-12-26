import { useState } from 'react'
import { messages } from '@/shared/messages'
import { SwitchField } from '@/shared/ui/switch-field'
import { PickAmounts } from './pick-amounts'
import type { SellableModel } from './sellable-queries'
import type { SaleUnit, SoldLine } from './sold-lines'

const texts = messages.selling

type PickFormProps = {
  model: SellableModel
  start?: { sizeId?: string; unit?: SaleUnit }
  lines: SoldLine[]
  replaces?: string
  onPick: (line: SoldLine) => void
}

export function PickForm({ model, start, lines, replaces, onPick }: PickFormProps) {
  const [only, ...others] = model.sizes
  const [sizeId, setSizeId] = useState(
    start?.sizeId ?? (others.length === 0 ? only?.id : undefined) ?? '',
  )
  const [chosen, setChosen] = useState(start?.unit)
  const size = model.sizes.find(({ id }) => id === sizeId)
  const known = lines.filter(
    (line) => line.model_id === model.id && line.size_id === sizeId,
  )
  const hasSets = (size?.colors.length ?? 0) > 1
  const unit = hasSets ? (chosen ?? known[0]?.unit ?? 'color_set') : 'single_piece'

  return (
    <div className="flex flex-col gap-5">
      {model.sizes.length > 1 ? (
        <SizeChoice sizes={model.sizes} chosen={sizeId} onChange={setSizeId} />
      ) : null}
      {hasSets ? (
        <SwitchField
          label={texts.unit}
          name="sold-as"
          choices={[
            { value: 'color_set', label: texts.kinds.color_set },
            { value: 'single_piece', label: texts.kinds.single_piece },
          ]}
          chosen={unit}
          onChange={({ target }) => setChosen(target.value as SaleUnit)}
        />
      ) : null}
      {size ? (
        <PickAmounts
          key={`${sizeId}:${unit}`}
          model={model}
          size={size}
          unit={unit}
          lines={lines}
          replaces={replaces}
          onPick={onPick}
        />
      ) : null}
    </div>
  )
}

type SizeChoiceProps = {
  sizes: SellableModel['sizes']
  chosen: string
  onChange: (sizeId: string) => void
}

function SizeChoice({ sizes, chosen, onChange }: SizeChoiceProps) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-semibold">{texts.size}</legend>
      <div className="flex flex-wrap gap-2">
        {sizes.map(({ id, name }) => (
          <label
            key={id}
            className="press flex min-h-12 cursor-pointer items-center rounded-full bg-wash px-5 font-semibold has-checked:bg-picked has-checked:text-on-satin has-focus-visible:ring-[3px] has-focus-visible:ring-primary/50"
          >
            <input
              type="radio"
              name="picked-size"
              className="sr-only"
              checked={id === chosen}
              onChange={() => onChange(id)}
            />
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
