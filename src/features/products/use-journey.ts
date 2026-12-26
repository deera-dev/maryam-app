import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { getJourney } from '@/shared/production/stage-requests'
import { productionReaders } from '@/shared/production/stages'

export function useJourney(modelId: string) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['production', 'journey', modelId],
    queryFn: () => getJourney(client, modelId),
    enabled: holdsRole(brand, productionReaders),
  })
}
