import { useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { choicesQuery, inUse } from '@/shared/records/use-choices'
import { useLastChoice } from '@/shared/records/use-last-choice'
import { stockLocationsQuery } from '@/shared/stock/use-stock-locations'
import type { OrderOutput } from './order-rules'
import { emptyOrder } from './order-start'

const kinds = [{ value: 'regional' }, { value: 'online' }]

export function useLikelyOrder() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const kind = useLastChoice('order-kind')
  const origin = useLastChoice('order-from')
  const account = useLastChoice('order-account')

  return {
    async startOrder() {
      const [locations, accounts] = await Promise.all([
        queryClient
          .ensureQueryData(stockLocationsQuery(client, brand.id))
          .catch(() => []),
        queryClient
          .ensureQueryData(choicesQuery(client, brand.id, 'cash_accounts'))
          .catch(() => []),
      ])
      const warehouses = locations.filter(
        ({ kind: place }) => place === 'finished_goods_warehouse',
      )
      return {
        ...emptyOrder(),
        kind: kind.likelyChoice(kinds) || 'regional',
        location_id:
          origin.likelyChoice(inUse(locations)) || origin.likelyChoice(inUse(warehouses)),
        paid_into: account.likelyChoice(inUse(accounts)),
      }
    },
    keepOrder(order: OrderOutput) {
      kind.keepChoice(order.kind)
      origin.keepChoice(order.location_id)
      if (order.payment === 'paid') account.keepChoice(order.paid_into)
    },
  }
}
