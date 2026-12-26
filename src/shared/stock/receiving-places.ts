import { type QueryClient, useQuery } from '@tanstack/react-query'
import { type AppClient, useClient } from '@/lib/supabase'
import { managesBrand, type StaffBrand, useCurrentStaff } from '@/shared/current-staff'
import { ownLocationsQuery } from './use-kept-locations'
import { stockLocationsQuery, useStockLocations } from './use-stock-locations'

type Place = { id: string; kind: string; archived_at: string | null }

function awaitsGoods(brand: StaffBrand, own: string[]) {
  return ({ id, kind, archived_at }: Place) =>
    !archived_at &&
    (kind === 'store'
      ? brand.roles.includes('cashier') && own.includes(id)
      : brand.roles.includes('distribution'))
}

export async function findAwaitingPlaces(
  client: AppClient,
  queryClient: QueryClient,
  brand: StaffBrand,
) {
  const [places, own] = await Promise.all([
    queryClient.ensureQueryData(stockLocationsQuery(client, brand.id)),
    brand.roles.includes('cashier')
      ? queryClient.ensureQueryData(ownLocationsQuery(client, brand.id))
      : [],
  ])
  return places.filter(awaitsGoods(brand, own)).map(({ id }) => id)
}

export function useReceivingPlaces() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const places = useStockLocations()
  const receivesAll = managesBrand(brand)
  const own = useQuery({
    ...ownLocationsQuery(client, brand.id),
    enabled: !receivesAll && brand.roles.includes('cashier'),
  })
  const awaits = awaitsGoods(brand, own.data ?? [])
  return (places.data ?? [])
    .filter((place) => (receivesAll ? !place.archived_at : awaits(place)))
    .map(({ name }) => name)
}
