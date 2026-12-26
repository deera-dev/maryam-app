import type { UseFormReturn } from 'react-hook-form'
import { formatNumber } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { MoneyField } from '@/shared/ui/money-field'
import {
  changePrice,
  type PriceInput,
  type PriceOutput,
  readPrices,
  writePrices,
} from './opening-prices'
import { nameOfLine, type PurchaseLine, unitOf } from './purchase-lines'
import type { Purchase } from './purchase-requests'

const texts = messages.openingMaterial

type PriceForm = UseFormReturn<PriceInput, unknown, PriceOutput>
type PriceFieldsProps = { form: PriceForm; purchase: Purchase }

export function OpeningPriceFields({ form, purchase }: PriceFieldsProps) {
  const { formState, setValue, watch } = form
  const { lines, kind, can_void } = purchase
  const typed = readPrices(watch('prices'))
  const missing = lines.filter(({ is_unpriced }) => is_unpriced)
  const known = can_void ? lines.filter(({ is_unpriced }) => !is_unpriced) : []

  const showPrice = (line: PurchaseLine) => (
    <MoneyField
      key={line.id}
      label={nameOfLine(line)}
      hint={joinFacts([
        `${formatNumber(line.quantity)} ${unitOf(line)}`,
        texts.pricePer.replace('{unit}', unitOf(line)),
      ])}
      value={typed[line.id] ?? (line.unit_price === null ? '' : String(line.unit_price))}
      onChange={(price) =>
        setValue('prices', writePrices(changePrice(typed, lines, line.id, price)), {
          shouldDirty: true,
          shouldValidate: formState.isSubmitted,
        })
      }
    />
  )

  return (
    <>
      {missing.length > 0 ? (
        <>
          <p>{texts.pricesHint[kind]}</p>
          {missing.map(showPrice)}
        </>
      ) : (
        <p>{texts.nothingToPrice}</p>
      )}
      {formState.errors.prices ? (
        <p role="alert" className="text-destructive">
          {formState.errors.prices.message}
        </p>
      ) : null}
      {known.length > 0 ? (
        <section aria-label={texts.alreadyPriced} className="flex flex-col gap-5">
          <h2 className="title text-2xl">{texts.alreadyPriced}</h2>
          {known.map(showPrice)}
        </section>
      ) : null}
    </>
  )
}
