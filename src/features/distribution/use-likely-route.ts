import { useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { inUse } from '@/shared/records/use-choices'
import { useLastChoice } from '@/shared/records/use-last-choice'
import { ownLocationsQuery } from '@/shared/stock/use-kept-locations'
import { stockLocationsQuery } from '@/shared/stock/use-stock-locations'

const noPlaces = (): string[] => []

export type Route = { from_location_id: string; to_location_id: string }

type Origin = { startsAt?: string | undefined; isWarehouse?: boolean }

export function useLikelyRoute() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const origin = useLastChoice('delivery-from')
  const destination = useLastChoice('delivery-to')

  const findOwn = () => queryClient.ensureQueryData(ownLocationsQuery(client, brand.id))

  return {
    async findRoute({ startsAt, isWarehouse }: Origin = {}): Promise<Route> {
      const keepsAll = holdsRole(brand, ['distribution'])
      const [locations, own] = await Promise.all([
        queryClient
          .ensureQueryData(stockLocationsQuery(client, brand.id))
          .catch(() => []),
        keepsAll ? noPlaces() : findOwn().catch(noPlaces),
      ])
      const choices = inUse(locations)
      const places = isWarehouse
        ? inUse(locations.filter(({ kind }) => kind !== 'store'))
        : choices
      const kept = places.filter(({ value }) => keepsAll || own.includes(value))
      const from =
        kept.find(({ value }) => value === startsAt)?.value ?? origin.likelyChoice(kept)
      const to = destination.likelyChoice(choices.filter(({ value }) => value !== from))
      return { from_location_id: from, to_location_id: to }
    },
    keepRoute({ from_location_id, to_location_id }: Route) {
      origin.keepChoice(from_location_id)
      destination.keepChoice(to_location_id)
    },
  }
}
