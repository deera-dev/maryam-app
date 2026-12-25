import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { SizePrice } from './product-requests'

export function describePrices(sizes: SizePrice[]) {
  const prices = sizes.flatMap(({ price }) => (price === null ? [] : [price]))
  if (prices.length === 0) return null
  const lowest = Math.min(...prices)
  const text = formatRupiah(lowest)
  return lowest === Math.max(...prices)
    ? text
    : messages.product.fromPrice.replace('{price}', text)
}
