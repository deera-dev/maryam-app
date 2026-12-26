import { formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { FabricUnit } from './fabric-queries'

export type FabricPrice = {
  lowest_price: number | null
  highest_price: number | null
  is_unpriced: boolean
}

export function priceOfColors(colors: (FabricPrice & { remaining: number })[]) {
  const inStock = colors.filter(({ remaining }) => remaining > 0)
  const counted = inStock.length > 0 ? inStock : colors
  const prices = counted.flatMap(({ lowest_price, highest_price }) =>
    [lowest_price, highest_price].filter((price) => price !== null),
  )
  return {
    lowest_price: prices.length > 0 ? Math.min(...prices) : null,
    highest_price: prices.length > 0 ? Math.max(...prices) : null,
    is_unpriced: counted.some(({ is_unpriced }) => is_unpriced),
  }
}

export function describeFabricPrice(price: FabricPrice, unit: FabricUnit) {
  const { lowest_price: from, highest_price: until, is_unpriced } = price
  const shown =
    from !== null && until !== null && until > from
      ? messages.list.between
          .replace('{from}', formatRupiah(from))
          .replace('{until}', formatRupiah(until))
      : from !== null && formatRupiah(from)
  return joinFacts([
    shown &&
      messages.purchase.unitPrice
        .replace('{price}', shown)
        .replace('{unit}', messages.fabric.units[unit].toLowerCase()),
    is_unpriced && messages.openingMaterial.unpriced,
  ])
}

export function priceHeading(rows: { unit: FabricUnit }[]) {
  const [unit = 'yard', ...others] = new Set(rows.map((row) => row.unit))
  const { prices } = messages.receiveFabric
  return `${others.length > 0 ? prices.both : prices[unit]} (Rp)`
}
