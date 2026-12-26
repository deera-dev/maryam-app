import { X } from 'lucide-react'
import { formatNumber } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import type { Reason } from '@/shared/reject-reasons/reason-queries'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { SwitchField } from '@/shared/ui/switch-field'
import type { FinishingCard } from './defect-requests'
import type { FinishingItem } from './model-requests'
import type { TypedDefect } from './typed-defects'

const texts = messages.finishingDefect
const unchosen = { value: '', label: messages.form.choose }

type DefectFieldsProps = {
  defect: TypedDefect
  place: number
  items: FinishingItem[]
  cards: FinishingCard[]
  reasons: Reason[]
  onChange: (defect: TypedDefect) => void
  onRemove: (() => void) | undefined
}

export function DefectFields(props: DefectFieldsProps) {
  const { defect, place, items, reasons, onChange, onRemove } = props
  const title = texts.place.replace('{place}', String(place))
  const cards = props.cards.filter(
    ({ product_item_id }) => product_item_id === defect.item,
  )
  const isRepair = defect.outcome === 'repair'

  function pickItem(item: string) {
    const own = props.cards.filter(({ product_item_id }) => product_item_id === item)
    const [only] = own
    onChange({
      ...defect,
      item,
      card: own.length === 1 && only ? only.sewing_card_id : '',
    })
  }

  return (
    <fieldset className="flex w-full min-w-0 flex-col gap-4 border-t pt-4">
      <legend className="sr-only">{title}</legend>
      <div className="flex items-center justify-between gap-3">
        <span aria-hidden className="title text-xl">
          {title}
        </span>
        {onRemove ? (
          <Button
            variant="outline"
            size="sm"
            aria-label={texts.remove.replace('{place}', String(place))}
            onClick={onRemove}
          >
            <X aria-hidden className="size-5" />
          </Button>
        ) : null}
      </div>
      <SelectField
        label={texts.item}
        value={defect.item}
        choices={[
          unchosen,
          ...items.map(({ id, color_name, size_name, remaining }) => ({
            value: id,
            label: `${color_name}, ${size_name} (${formatNumber(remaining)})`,
          })),
        ]}
        onChange={({ target }) => pickItem(target.value)}
      />
      <SwitchField
        label={messages.inspection.outcome}
        name={`outcome-${defect.id}`}
        choices={toOptions(texts.outcomes)}
        chosen={defect.outcome}
        onChange={({ target }) =>
          onChange({ ...defect, outcome: target.value as TypedDefect['outcome'] })
        }
      />
      <SelectField
        label={messages.inspection.reason}
        value={defect.reason}
        choices={[
          unchosen,
          ...reasons.map(({ id, name }) => ({ value: id, label: name })),
        ]}
        onChange={({ target }) => onChange({ ...defect, reason: target.value })}
      />
      {defect.item ? (
        <SelectField
          label={texts.card}
          hint={isRepair ? texts.cardHint : texts.optionalCard}
          value={defect.card}
          choices={[
            isRepair ? unchosen : { value: '', label: texts.noCard },
            ...cards.map(
              ({ sewing_card_id, number, maker_code, maker_name, quantity }) => ({
                value: sewing_card_id,
                label: joinFacts([
                  number,
                  maker_code,
                  maker_name,
                  formatPieces(quantity),
                ]),
              }),
            ),
          ]}
          onChange={({ target }) => onChange({ ...defect, card: target.value })}
        />
      ) : null}
      <FormField
        label={messages.sewingCard.pieces}
        inputMode="numeric"
        autoComplete="off"
        value={defect.quantity}
        onChange={({ target }) => onChange({ ...defect, quantity: target.value })}
      />
    </fieldset>
  )
}
