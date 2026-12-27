import { Plus } from 'lucide-react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { MoneyField } from '@/shared/ui/money-field'
import { canAddSpread, readAmounts } from './typed-rates'

const texts = messages.cuttingRate

type SpreadAmountsProps = {
  typed: string
  error: string | undefined
  onChange: (typed: string) => void
}

export function SpreadAmounts({ typed, error, onChange }: SpreadAmountsProps) {
  const amounts = readAmounts(typed)
  const change = (next: string[]) => onChange(JSON.stringify(next))

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {amounts.map((amount, place) => {
          const spreads = String(place + 1)
          return (
            <MoneyField
              key={spreads}
              label={messages.cuttingWage.spreads.replace('{amount}', spreads)}
              value={amount}
              onChange={(next) => change(amounts.with(place, next))}
            />
          )
        })}
      </div>
      {canAddSpread(amounts) ? (
        <Button
          variant="outline"
          className="self-start"
          onClick={() => change([...amounts, ''])}
        >
          <Plus aria-hidden className="size-5" />
          {texts.addSpread}
        </Button>
      ) : null}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
    </>
  )
}
