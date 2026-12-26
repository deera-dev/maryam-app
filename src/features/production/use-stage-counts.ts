import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { countStages } from '@/shared/production/stage-requests'
import { productionReaders } from '@/shared/production/stages'

export function useStageCounts() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['production', 'stages', brand.id],
    queryFn: () => countStages(client, brand.id),
    enabled: holdsRole(brand, productionReaders),
  })
}
