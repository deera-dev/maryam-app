import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { inUse } from '@/shared/records/use-choices'
import { useStockLocations } from './use-stock-locations'

export function useKeptLocations() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const locations = useStockLocations()
  const keepsAll = holdsRole(brand, ['distribution'])
  const own = useQuery({
    queryKey: ['locations', 'own', brand.id],
    enabled: !keepsAll,
    queryFn: async () => {
      const { data, error } = await client
        .from('staff_locations')
        .select('location_id')
        .eq('brand_id', brand.id)
      if (error) throw error
      return data.map(({ location_id }) => location_id)
    },
  })
  const choices = inUse(locations.data).filter(
    ({ value }) => keepsAll || own.data?.includes(value),
  )
  const isLoaded = locations.data && (keepsAll || own.data)
  return {
    choices,
    hint: isLoaded && choices.length === 0 ? messages.location.noneKept : undefined,
  }
}
