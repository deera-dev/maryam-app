import { formatQuantity } from '@/shared/fabrics/fabric-names'
import type { FabricUnit } from '@/shared/fabrics/fabric-queries'
import { formatDay } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import type { ColorwayPreview } from './cutting-requests'

const texts = messages.cutting

type LotFieldsProps = {
  name: string
  fabricUnit: FabricUnit
  lots: ColorwayPreview['lots']
  typed: Record<string, string>
  onChange: (typed: Record<string, string>) => void
  onAutomatic: () => void
}

export function LotFields(props: LotFieldsProps) {
  const { name, fabricUnit, lots, typed, onChange, onAutomatic } = props
  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2 font-bold">{name}</legend>
      {lots.map(({ lot_id, code, purchased_on, remaining, quantity }) => {
        const left = formatQuantity(remaining, fabricUnit)
        return (
          <FormField
            key={lot_id}
            label={texts.lot
              .replace('{code}', code)
              .replace('{date}', formatDay(purchased_on))}
            hint={messages.fabric.left.replace('{amount}', left)}
            error={
              quantity > remaining ? texts.short.replace('{amount}', left) : undefined
            }
            inputMode="decimal"
            autoComplete="off"
            value={typed[lot_id] ?? ''}
            onChange={({ target }) => onChange({ ...typed, [lot_id]: target.value })}
          />
        )
      })}
      <Button
        variant="link"
        size="inline"
        className="self-start"
        aria-label={`${texts.automaticLots}, ${name}`}
        onClick={onAutomatic}
      >
        {texts.automaticLots}
      </Button>
    </fieldset>
  )
}
