import { formatQuantity } from '@/shared/fabrics/fabric-names'
import type { FabricUnit } from '@/shared/fabrics/fabric-queries'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import type { ColorwayPreview } from './cutting-requests'
import { LotFields } from './lot-fields'
import { isUsed, type UsedColorway } from './used-fabrics'

const texts = messages.cutting

type ColorwayFieldProps = {
  name: string
  remaining: number
  fabricUnit: FabricUnit
  canCopy: boolean
  used: UsedColorway
  preview: ColorwayPreview | undefined
  onChange: (used: UsedColorway) => void
}

export function ColorwayField(props: ColorwayFieldProps) {
  const { name, fabricUnit, canCopy, used, preview, onChange } = props
  const lots = preview?.lots ?? []
  const remaining = preview
    ? lots.reduce((sum, lot) => sum + lot.remaining, 0)
    : props.remaining

  if (used.lots) {
    return (
      <LotFields
        name={name}
        fabricUnit={fabricUnit}
        lots={lots}
        typed={used.lots}
        onChange={(typed) => onChange({ ...used, lots: typed })}
        onAutomatic={() => onChange({ ...used, lots: null })}
      />
    )
  }

  const taken = isUsed(used) ? lots.filter(({ quantity }) => quantity > 0) : []
  const amounts = taken.map(({ code, quantity }) =>
    taken.length === 1 ? code : `${code} ${formatQuantity(quantity, fabricUnit)}`,
  )
  const isShort = isUsed(used) && preview !== undefined && preview.missing > 0
  const left = formatQuantity(remaining, fabricUnit)

  return (
    <div className="flex flex-col items-start gap-1 [&>:first-child]:w-full">
      <FormField
        label={name}
        inputMode="decimal"
        autoComplete="off"
        value={used.quantity}
        hint={
          taken.length > 0
            ? texts.fromLots.replace('{lots}', amounts.join(', '))
            : messages.fabric.left.replace('{amount}', left)
        }
        error={isShort ? texts.short.replace('{amount}', left) : undefined}
        onChange={({ target }) => onChange({ ...used, quantity: target.value })}
      />
      {lots.length > 1 && isUsed(used) ? (
        <Button
          variant="link"
          size="inline"
          aria-label={`${texts.chooseLots}, ${name}`}
          onClick={() =>
            onChange({
              ...used,
              lots: Object.fromEntries(
                canCopy
                  ? taken.map(({ lot_id, quantity }) => [
                      lot_id,
                      String(quantity).replace('.', ','),
                    ])
                  : [],
              ),
            })
          }
        >
          {texts.chooseLots}
        </Button>
      ) : null}
    </div>
  )
}
