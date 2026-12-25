import { queryOptions, useQuery } from '@tanstack/react-query'
import { type AppClient, useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'

export function stockLocationsQuery(client: AppClient, brandId: string) {
  return queryOptions({
    queryKey: ['locations', 'stock', brandId],
    queryFn: async () => {
      const { data, error } = await client
        .from('locations')
        .select('id, name, kind, archived_at')
        .eq('brand_id', brandId)
        .neq('kind', 'fabric_warehouse')
        .order('kind')
        .order('name')
      if (error) throw error
      return data
    },
  })
}

export function useStockLocations() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery(stockLocationsQuery(client, brand.id))
}
