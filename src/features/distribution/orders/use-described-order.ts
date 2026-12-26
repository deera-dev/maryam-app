import { formatDay, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { nameOf, useChoices } from '@/shared/records/use-choices'
import { amountsIn } from '@/shared/sale-goods/typed-goods'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import type { OrderInput } from './order-rules'

const texts = messages.order

export function useDescribedOrder(): Partial<
  Record<keyof OrderInput, (value: string) => string>
> {
  const locations = useStockLocations()
  const accounts = useChoices('cash_accounts')
  const showMoney = (amount: string) => formatRupiah(Number(amount))
  return {
    kind: (kind) => texts.kinds[kind === 'online' ? 'online' : 'regional'],
    reseller_id: () => texts.otherReseller,
    location_id: (id) => nameOf(locations.data, id),
    ordered_on: (day) => (day ? formatDay(day) : ''),
    goods: (goods) =>
      texts.typedLines.replace('{amount}', String(amountsIn(goods).length)),
    discount: showMoney,
    shipping_fee: showMoney,
    payment: (payment) => texts.payNow[payment === 'paid' ? 'paid' : 'unpaid'],
    paid_into: (id) => nameOf(accounts.data, id),
  }
}
