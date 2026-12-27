import { useState } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import type { CostItem } from '../cost-requests'
import { describeCounted, describeSum } from './describe-row'
import { NameField } from './name-field'
import { type CostRow, type RowField, sharedParts } from './typed-costs'

const texts = messages.costForm

export type TypedRowProps = {
  row: CostRow
  title: string
  names?: string[] | undefined
  problems: Partial<Record<RowField, string>>
  counted: CostItem | undefined
  pieces: number
  onChange: (changes: Partial<CostRow>) => void
  onRemove?: (() => void) | undefined
}

export function TypedRow(props: TypedRowProps) {
  const { row, title, names, problems, counted, pieces, onChange, onRemove } = props
  const [isOpen, setIsOpen] = useState(row.quantity === '' || row.quantity === '0')
  const { part, standard = '' } = row
  const isStandard = standard !== ''
  const isCounted = part === 'supply'
  const hasName = !isStandard && names !== undefined
  const note = describeCounted(counted, pieces)
  const sum = describeSum(row)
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
        <NameField
          title={title}
          value={row.name ?? ''}
          names={names}
          error={problems.name}
          onChange={(name) => onChange({ name })}
          onRemove={onRemove}
        />
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        {isCounted ? (
          <FormField
            label={texts.eachPiece}
            aria-label={label(texts.eachPiece)}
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
          label={priceLabel(row)}
          aria-label={label(priceLabel(row))}
          value={row.price ?? ''}
          error={problems.price}
          onChange={(price) => onChange({ price })}
        />
        {sharedParts.includes(part) ? (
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

function priceLabel({ part }: CostRow) {
  if (part === 'supply') return texts.priceEach
  return sharedParts.includes(part) ? texts.cost : texts.costEach
}
