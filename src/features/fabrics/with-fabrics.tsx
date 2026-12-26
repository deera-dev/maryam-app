import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { Loading } from '@/shared/loading'
import { RetryMessage } from '@/shared/retry-message'
import {
  buildFabricDirectory,
  type FabricDirectory,
  listFabricsWithColors,
} from './fabric-directory'

type WithFabricsProps = { children: (fabrics: FabricDirectory) => ReactNode }

export function WithFabrics({ children }: WithFabricsProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const fabrics = useQuery({
    queryKey: ['fabrics', 'with-colors', brand.id],
    queryFn: () => listFabricsWithColors(client, brand.id),
  })
  const directory = useMemo(
    () => fabrics.data && buildFabricDirectory(fabrics.data),
    [fabrics.data],
  )
  if (directory) return children(directory)
  return fabrics.isError ? (
    <RetryMessage error={fabrics.error} onRetry={() => fabrics.refetch()} />
  ) : (
    <Loading />
  )
}
