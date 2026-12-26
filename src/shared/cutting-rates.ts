import { useQuery } from '@tanstack/react-query'
import type { AppClient } from '@/lib/supabase'
import { useClient } from '@/lib/supabase'
import { type StaffRole, useCurrentStaff } from '@/shared/current-staff'

export type CuttingRate = { spreads: number; amount: number }
export const cuttingWageReaders: StaffRole[] = ['cutting', 'sewing', 'finance']
export const mostSpreads = 50

async function findCuttingRates(client: AppClient, brandId: string, day: string) {
  const { data, error } = await client.rpc('find_cutting_rates', {
    brand_id: brandId,
    day,
  })
  if (error) throw error
  return data as CuttingRate[]
}

export function useCuttingRates(day: string) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['cutting_rates', brand.id, 'on', day],
    queryFn: () => findCuttingRates(client, brand.id, day),
    enabled: day !== '',
  })
}
