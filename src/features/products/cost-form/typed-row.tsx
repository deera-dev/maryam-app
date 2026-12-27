import { X } from 'lucide-react'
import { useId, useState } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import type { CostItem } from '../cost-requests'
import { describeCounted, describeSum } from './describe-row'
import { type CostRow, type RowField, sharedParts } from './typed-costs'

const texts = messages.costForm

type TypedRowProps = {
  row: CostRow
  title: string
  unit?: string | undefined
  names?: string[] | undefined
  problems: Partial<Record<RowField, string>>
  counted: CostItem | undefined
  pieces: number
  onChange: (changes: Partial<CostRow>) => void
  onRemove?: (() => void) | undefined
}

export function TypedRow(props: TypedRowProps) {
  const { row, title, unit, names, problems, counted, pieces, onChange, onRemove } = props
  const listId = useId()
  const [isOpen, setIsOpen] = useState(row.quantity === '' || row.quantity === '0')
  const { part, standard = '' } = row
  const isStandard = standard !== ''
  const isCounted = part === 'fabric' || part === 'supply'
  const hasName = !isStandard && names !== undefined
  const note = describeCounted(counted, pieces)
  const sum = describeSum(row)
  const quantityLabel = part === 'fabric' ? `${texts.used} (${unit})` : texts.eachPiece
  const label = (field: string) => `${field}, ${title}`

  if (isStandard && !isOpen) {
    return (
      <li className="flex flex-wrap items-center justify-between gap-x-4 border-b pb-3 last:border-b-0 last:pb-0">
        <span className="min-w-0 flex-1">
          <span className="block break-words font-bold">{title}</span>
          <span className="block text-muted-foreground">{note ?? sum}</span>
        </span>
        <Button
          variant="link"
          size="inline"
          aria-label={texts.changeRow.replace('{name}', title)}
          onClick={() => setIsOpen(true)}
        >
          {texts.change}
        </Button>
      </li>
    )
  }

  return (
    <li className="flex flex-col gap-2 border-b pb-4 last:border-b-0 last:pb-0">
      {isStandard ? <span className="font-bold">{title}</span> : null}
      {hasName ? (
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <FormField
              label={texts.name}
              aria-label={label(texts.name)}
              list={names.length > 0 ? listId : undefined}
              autoComplete="off"
              maxLength={60}
              value={row.name}
              error={problems.name}
              onChange={({ target }) => onChange({ name: target.value })}
            />
            <datalist id={listId}>
              {names.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          </div>
          {onRemove ? (
            <Button
              variant="outline"
              size="sm"
              className="mt-3.5 w-12 px-0"
              aria-label={texts.removeRow.replace('{name}', title)}
              onClick={onRemove}
            >
              <X aria-hidden className="size-5" />
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        {isCounted ? (
          <FormField
            label={quantityLabel}
            aria-label={label(quantityLabel)}
            inputMode="decimal"
            autoComplete="off"
            placeholder="0"
            value={row.quantity}
            error={problems.quantity}
            onChange={({ target }) =>
              onChange({ quantity: target.value.replace(/[^\d.,]/g, '').slice(0, 12) })
            }
          />
        ) : null}
        <MoneyField
          label={priceLabel(row, unit)}
          aria-label={label(priceLabel(row, unit))}
          value={row.price ?? ''}
          error={problems.price}
          onChange={(price) => onChange({ price })}
        />
        {part === 'fabric' || sharedParts.includes(part) ? (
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
        ) : null}
      </div>
      {note || sum ? (
        <p className="break-words px-1 font-semibold">{note ?? sum}</p>
      ) : null}
    </li>
  )
}

function priceLabel({ part }: CostRow, unit = '') {
  if (part === 'fabric') return texts.pricePer.replace('{unit}', unit)
  if (part === 'supply') return texts.priceEach
  return sharedParts.includes(part) ? texts.cost : texts.costEach
}
