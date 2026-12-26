import { useQueries } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { fabricName } from '@/shared/fabrics/fabric-names'
import { getFabric } from '@/shared/fabrics/fabric-queries'

export function useFabricNames(ids: string[]) {
  const client = useClient()
  return useQueries({
    queries: ids.map((id) => ({
      queryKey: ['fabrics', 'chosen', id],
      queryFn: () => getFabric(client, id),
    })),
    combine: (fabrics) => fabrics.map(({ data }) => (data ? fabricName(data) : null)),
  })
}

export function useFabricName(id: string) {
  const [name = null] = useFabricNames(id ? [id] : [])
  return name
}
