import { useQuery, useQueryClient } from '@tanstack/react-query'
import { type AppClient, useClient } from '@/lib/supabase'
import { holdsRole, managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { inUse } from '@/shared/records/use-choices'
import { useLastChoice } from '@/shared/records/use-last-choice'
import { ownLocationsQuery } from '@/shared/stock/use-kept-locations'
import { stockLocationsQuery } from '@/shared/stock/use-stock-locations'

async function loadStores(
  client: AppClient,
  brandId: string,
  queryClient: ReturnType<typeof useQueryClient>,
  seesAll: boolean,
) {
  const [locations, own] = await Promise.all([
    queryClient.fetchQuery(stockLocationsQuery(client, brandId)),
    seesAll
      ? ([] as string[])
      : queryClient.fetchQuery(ownLocationsQuery(client, brandId)),
  ])
  return locations.filter(
    ({ id, kind }) => kind === 'store' && (seesAll || own.includes(id)),
  )
}

function useStoreList(name: string, seesAll: boolean) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['locations', name, brand.id],
    queryFn: () => loadStores(client, brand.id, queryClient, seesAll),
  })
}

export function useReadStores() {
  const { brand } = useCurrentStaff()
  return useStoreList('stores-read', holdsRole(brand, ['finance']))
}

export function useSellingStores() {
  const { brand } = useCurrentStaff()
  const stores = useStoreList('stores-selling', managesBrand(brand))
  const { likelyChoice, keepChoice } = useLastChoice('store')
  const choices = inUse(stores.data)
  return {
    choices,
    isLoaded: stores.data !== undefined,
    error: stores.error,
    refetch: stores.refetch,
    likelyStore: likelyChoice(choices),
    keepStore: keepChoice,
  }
}
