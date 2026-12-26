import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { Stepper } from '@/shared/ui/stepper'
import { everythingLeft, type ReturnableLine, readReturned } from './returned-goods'

const texts = messages.salesReturn

type ReturnedGoodsFieldsProps = {
  lines: ReturnableLine[]
  value: string
  error?: string | undefined
  onChange: (value: string) => void
}

export function ReturnedGoodsFields({
  lines,
  value,
  error,
  onChange,
}: ReturnedGoodsFieldsProps) {
  const amounts = readReturned(value)
  const change = (next: Record<string, number>) => onChange(JSON.stringify(next))

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => change(everythingLeft(lines))}
      >
        {texts.everything}
      </Button>
      {lines.map(({ key, name, items }) => (
        <fieldset key={key} className="panel flex min-w-0 flex-col gap-4 p-5">
          <legend className="sr-only">{name}</legend>
          <p aria-hidden className="font-bold text-lg">
            {name}
          </p>
          {items.map(({ id, color_name, quantity, returned }) =>
            quantity > returned ? (
              <Stepper
                key={id}
                label={color_name}
                hint={texts.sold.replace('{amount}', formatNumber(quantity - returned))}
                value={amounts[id] ?? 0}
                max={quantity - returned}
                onChange={(amount) => change({ ...amounts, [id]: amount })}
              />
            ) : (
              <p key={id} className="text-muted-foreground">
                {texts.allReturned.replace('{color}', () => color_name)}
              </p>
            ),
          )}
        </fieldset>
      ))}
      {error ? (
        <p role="alert" className="px-5 text-destructive">
          {error}
        </p>
      ) : null}
    </>
  )
}
