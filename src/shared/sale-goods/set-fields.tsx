import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { FormField } from '@/shared/ui/form-field'
import { priceOf } from './sale-lines'
import { itemsLeft, type SellableSize } from './sellable-items'
import { readAmount, type TypedModel } from './typed-goods'

const texts = messages.saleGoods

type SetFieldsProps = {
  sizes: SellableSize[]
  typed: TypedModel
  missing: Map<string, number>
  onChange: (typed: TypedModel) => void
}

export function SetFields({ sizes, typed, missing, onChange }: SetFieldsProps) {
  return (
    <fieldset className="w-full min-w-0">
      <legend className="mb-2 font-bold">{texts.sets}</legend>
      <div className="grid grid-cols-2 items-start gap-3">
        {sizes.map((size) => {
          const chosen = size.items.filter(({ id }) => !typed.leftOut.includes(id))
          const short = chosen.filter(({ id }) => missing.has(id))
          const isTyped = readAmount(typed.sets[size.id]) !== 0
          const asksColors =
            isTyped && (short.length > 0 || chosen.length < size.items.length)
          const [first] = size.items
          const price = first ? priceOf(typed, first) : null
          return (
            <div key={size.id} className={asksColors ? 'col-span-2' : undefined}>
              <FormField
                label={size.name}
                hint={[
                  texts.setsLeft.replace(
                    '{amount}',
                    formatNumber(
                      chosen.length > 0 ? Math.min(...chosen.map(itemsLeft)) : 0,
                    ),
                  ),
                  price ? formatRupiah(price) : texts.noPrice,
                ].join(' · ')}
                error={
                  isTyped && short.length > 0
                    ? texts.incomplete.replace(
                        '{colors}',
                        short
                          .map(({ id, color_name }) =>
                            texts.missingColor
                              .replace('{color}', color_name)
                              .replace('{amount}', formatPieces(missing.get(id) ?? 0)),
                          )
                          .join(', '),
                      )
                    : undefined
                }
                inputMode="numeric"
                autoComplete="off"
                value={typed.sets[size.id] ?? ''}
                onChange={({ target }) =>
                  onChange({ ...typed, sets: { ...typed.sets, [size.id]: target.value } })
                }
              />
              {asksColors ? (
                <div className="pt-3">
                  <ChoiceChips
                    label={texts.colorsIn.replace('{size}', size.name)}
                    options={size.items.map(({ id, color_name }) => ({
                      value: id,
                      label: color_name,
                    }))}
                    chosen={chosen.map(({ id }) => id)}
                    onChange={(ids) =>
                      onChange({
                        ...typed,
                        leftOut: [
                          ...typed.leftOut.filter(
                            (id) => !size.items.some((item) => item.id === id),
                          ),
                          ...size.items
                            .filter(({ id }) => !ids.includes(id))
                            .map(({ id }) => id),
                        ],
                      })
                    }
                  />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>
    </fieldset>
  )
}
