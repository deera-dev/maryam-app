import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { SellableModel, SellableSize } from './sellable-queries'
import { lineId, type SaleUnit, type SoldLine, takenElsewhere } from './sold-lines'

const texts = messages.selling

export type OfferedColor = { id: string; name: string; left: number }

export function offeredColors(
  size: SellableSize,
  lines: SoldLine[],
  ownLineId: string,
): OfferedColor[] {
  return size.colors.map(({ id, name, quantity }) => ({
    id,
    name,
    left: Math.max(quantity - takenElsewhere(lines, id, ownLineId), 0),
  }))
}

export function splitSet(colors: OfferedColor[], count: number) {
  return {
    full: colors.filter(({ left }) => left >= count),
    lacking: colors.filter(({ left }) => left < count),
  }
}

export function describeLacking(lacking: OfferedColor[]) {
  const colors = lacking.map(({ name, left }) =>
    left === 0
      ? texts.usedUp.replace('{color}', name)
      : texts.onlyLeft
          .replace('{color}', name)
          .replace('{amount}', () => formatNumber(left)),
  )
  return texts.shortSet.replace('{colors}', () => colors.join(', '))
}

type PickedLine = {
  model: Pick<SellableModel, 'id' | 'code'>
  size: SellableSize
  unit: SaleUnit
  price: string
  items: SoldLine['items']
}

export function buildLine({ model, size, unit, price, items }: PickedLine): SoldLine {
  return {
    id: lineId(model.id, size.id, unit),
    model_id: model.id,
    code: model.code,
    size_id: size.id,
    size_name: size.name,
    unit,
    price,
    listed_price: size.price === null ? '' : String(size.price),
    items,
  }
}
