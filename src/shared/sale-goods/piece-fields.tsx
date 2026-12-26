import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { PiecesGroup } from '@/shared/stock/pieces-group'
import { colorsOf, itemsLeft, type SellableItem } from './sellable-items'
import type { TypedModel } from './typed-goods'

const texts = messages.delivery

type PieceFieldsProps = {
  items: SellableItem[]
  typed: TypedModel
  missing: Map<string, number>
  onChange: (typed: TypedModel) => void
}

export function PieceFields({ items, typed, missing, onChange }: PieceFieldsProps) {
  const describe = (item: SellableItem) => {
    const amount = formatNumber(itemsLeft(item))
    return typed.pieces[item.id] && missing.has(item.id)
      ? { error: texts.onlyHas.replace('{amount}', amount) }
      : { hint: texts.available.replace('{amount}', amount) }
  }
  return colorsOf(items).map(({ name, items: sizes }) => (
    <PiecesGroup
      key={name}
      name={name}
      sizes={sizes.map((item) => ({
        id: item.id,
        name: item.size_name,
        ...describe(item),
      }))}
      typed={typed.pieces}
      onChange={(pieces) => onChange({ ...typed, pieces })}
    />
  ))
}
