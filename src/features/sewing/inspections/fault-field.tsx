import { X } from 'lucide-react'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import type { Reason } from '@/shared/reject-reasons/reason-queries'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import type { Fault } from './inspected-pieces'
import type { CardColor } from './inspection-requests'

const texts = messages.inspection

type FaultFieldProps = {
  fault: Fault
  place: number
  colors: CardColor[]
  reasons: Reason[]
  onChange: (fault: Fault) => void
  onRemove: () => void
}

export function FaultField(props: FaultFieldProps) {
  const { fault, place, colors, reasons, onChange, onRemove } = props
  const title = texts.fault.replace('{place}', String(place))

  return (
    <fieldset className="flex min-w-0 flex-col gap-4 rounded-card bg-wash p-4">
      <legend className="sr-only">{title}</legend>
      <div className="flex items-center justify-between gap-3">
        <span aria-hidden className="font-bold">
          {title}
        </span>
        <Button
          variant="outline"
          size="sm"
          aria-label={texts.removeFault.replace('{place}', String(place))}
          onClick={onRemove}
        >
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      <SelectField
        label={texts.reason}
        value={fault.reason}
        choices={[
          { value: '', label: texts.chooseReason },
          ...reasons.map(({ id, name }) => ({ value: id, label: name })),
        ]}
        onChange={({ target }) => onChange({ ...fault, reason: target.value })}
      />
      <SelectField
        label={texts.outcome}
        value={fault.outcome}
        choices={toOptions(texts.faults)}
        onChange={({ target }) =>
          onChange({ ...fault, outcome: target.value as Fault['outcome'] })
        }
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] items-start gap-3">
        {colors.length > 1 ? (
          <SelectField
            label={messages.color.title}
            value={fault.color}
            choices={colors.map(({ id, name }) => ({ value: id, label: name }))}
            onChange={({ target }) => onChange({ ...fault, color: target.value })}
          />
        ) : null}
        <FormField
          label={texts.pieces}
          inputMode="numeric"
          autoComplete="off"
          value={fault.quantity}
          onFocus={({ target }) => target.select()}
          onChange={({ target }) => onChange({ ...fault, quantity: target.value })}
        />
      </div>
    </fieldset>
  )
}
