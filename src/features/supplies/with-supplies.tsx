import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { Loading } from '@/shared/loading'
import { RetryMessage } from '@/shared/retry-message'
import { listKnownSupplies } from './buy-requests'
import { buildSupplyDirectory, type SupplyDirectory } from './supply-directory'

type WithSuppliesProps = { children: (supplies: SupplyDirectory) => ReactNode }

export function WithSupplies({ children }: WithSuppliesProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const known = useQuery({
    queryKey: ['supplies', 'known', brand.id],
    queryFn: () => listKnownSupplies(client, brand.id),
  })
  const supplies = useMemo(
    () => known.data && buildSupplyDirectory(known.data),
    [known.data],
  )
  if (supplies) return children(supplies)
  return known.isError ? (
    <RetryMessage error={known.error} onRetry={() => known.refetch()} />
  ) : (
    <Loading />
  )
}
