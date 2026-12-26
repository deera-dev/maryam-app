import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { MoneyField } from '@/shared/ui/money-field'
import type { SellableSize } from './sellable-items'
import type { TypedModel } from './typed-goods'

const texts = messages.saleGoods

type PriceFieldsProps = {
  sizes: SellableSize[]
  typed: TypedModel
  onChange: (typed: TypedModel) => void
}

export function PriceFields({ sizes, typed, onChange }: PriceFieldsProps) {
  return (
    <fieldset className="w-full min-w-0">
      <legend className="mb-2 font-bold">{texts.prices}</legend>
      <div className="grid grid-cols-2 items-start gap-3">
        {sizes.map(({ id, name, price }) => (
          <MoneyField
            key={id}
            label={name}
            hint={
              price ? texts.usualPrice.replace('{price}', formatRupiah(price)) : undefined
            }
            value={typed.prices[id] ?? (price ? String(price) : '')}
            onChange={(value) =>
              onChange({ ...typed, prices: { ...typed.prices, [id]: value } })
            }
          />
        ))}
      </div>
    </fieldset>
  )
}
