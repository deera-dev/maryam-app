import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { getProduct } from './product-requests'

export function useProduct(modelId: string) {
  const client = useClient()
  return useQuery({
    queryKey: ['products', 'detail', modelId],
    queryFn: () => getProduct(client, modelId),
  })
}
