import { useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { inUse } from '@/shared/records/use-choices'
import { useLastChoice } from '@/shared/records/use-last-choice'
import { stockLocationsQuery } from '@/shared/stock/use-stock-locations'

export function useLikelyWarehouse() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { likelyChoice, keepChoice } = useLastChoice('finishing-warehouse')

  return {
    keepWarehouse: keepChoice,
    async findWarehouse() {
      const locations = await queryClient
        .ensureQueryData(stockLocationsQuery(client, brand.id))
        .catch(() => [])
      const warehouses = locations.filter(({ kind }) => kind !== 'store')
      return likelyChoice(inUse(locations)) || likelyChoice(inUse(warehouses))
    },
  }
}
