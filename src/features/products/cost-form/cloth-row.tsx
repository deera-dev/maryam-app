import { type LengthUnit, lengthChoices } from '@/shared/fabrics/fabric-length'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { SelectField } from '@/shared/ui/select-field'
import { describeCloth, describeCounted } from './describe-row'
import { NameField } from './name-field'
import { type CostRow, isPlain } from './typed-costs'
import type { TypedRowProps } from './typed-row'

const texts = messages.costForm

export function ClothRow(props: TypedRowProps) {
  const { row, title, names = [], problems, counted, pieces, onRemove } = props
  const onChange = (changes: Partial<CostRow>) =>
    props.onChange(isPlain(row) && !changes.name ? { unit: 'yard', ...changes } : changes)
  const isPanel = row.unit === 'panel'
  const pricePer = messages.receiveFabric.prices[isPanel ? 'panel' : 'yard']
  const used = isPanel ? `${texts.used} (panel)` : texts.used
  const label = (field: string) => `${field}, ${title}`
  const note = describeCounted(counted, pieces)

  return (
    <li className="flex flex-col gap-2 border-b pb-4 last:border-b-0 last:pb-0">
      {row.main ? (
        <p className="break-words px-1 font-bold">
          {title}
          <span className="block font-normal text-muted-foreground">
            {messages.cutting.mainFabric}
          </span>
        </p>
      ) : (
        <NameField
          title={title}
          value={row.name ?? ''}
          names={names}
          error={problems.name}
          onChange={(name) => onChange({ name })}
          onRemove={onRemove}
        />
      )}
      <div className="grid grid-cols-2 gap-2">
        <FormField
          label={used}
          aria-label={label(used)}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={row.quantity}
          error={problems.quantity}
          onChange={({ target }) =>
            onChange({ quantity: target.value.replace(/[^\d.,]/g, '').slice(0, 12) })
          }
        />
        {isPanel ? null : (
          <SelectField
            label={messages.receiveFabric.unit}
            aria-label={label(messages.receiveFabric.unit)}
            choices={lengthChoices}
            value={row.unit || 'yard'}
            onChange={({ target }) => onChange({ unit: target.value as LengthUnit })}
          />
        )}
        <FormField
          label={texts.forPieces}
          aria-label={label(texts.forPieces)}
          inputMode="numeric"
          autoComplete="off"
          placeholder="1"
          value={row.pieces}
          error={problems.pieces}
          onChange={({ target }) =>
            onChange({ pieces: target.value.replace(/\D/g, '').slice(0, 7) })
          }
        />
        <MoneyField
          label={pricePer}
          aria-label={label(pricePer)}
          value={row.price ?? ''}
          error={problems.price}
          hint={row.known && row.price === row.known ? texts.knownPrice : undefined}
          onChange={(price) => onChange({ price })}
        />
      </div>
      {note ? (
        <p className="break-words px-1 font-semibold">{note}</p>
      ) : (
        describeCloth(row).map((line) => (
          <p key={line} className="break-words px-1 font-semibold">
            {line}
          </p>
        ))
      )}
    </li>
  )
}
