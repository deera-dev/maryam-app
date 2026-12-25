import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'

export function useStockLocations() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['locations', 'stock', brand.id],
    queryFn: async () => {
      const { data, error } = await client
        .from('locations')
        .select('id, name, kind, archived_at')
        .eq('brand_id', brand.id)
        .neq('kind', 'fabric_warehouse')
        .order('kind')
        .order('name')
      if (error) throw error
      return data
    },
  })
}
