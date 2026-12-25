import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import { type AppClient, useClient } from '@/lib/supabase'

type OpenedOrder = Database['public']['Functions']['get_work_order']['Returns'][number]
type EmptyColumn =
  | 'own_short_code'
  | 'pattern_code'
  | 'change_note'
  | 'note'
  | 'photo_path'
  | 'product_model_id'
  | 'created_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'

export const namedRules = z.array(z.object({ id: z.string(), name: z.string() }))
type Named = z.infer<typeof namedRules>

export type WorkOrder = Omit<OpenedOrder, EmptyColumn | 'sizes' | 'combinations'> & {
  [Column in EmptyColumn]: string | null
} & { sizes: Named; combinations: Named }

export async function getWorkOrder(
  client: AppClient,
  orderId: string,
): Promise<WorkOrder | null> {
  const { data, error } = await client
    .rpc('get_work_order', { work_order_id: orderId })
    .maybeSingle()
  if (error) throw error
  return (
    data && {
      ...data,
      sizes: namedRules.parse(data.sizes),
      combinations: namedRules.parse(data.combinations),
    }
  )
}

export function useWorkOrder(orderId: string) {
  const client = useClient()
  return useQuery({
    queryKey: ['work_orders', 'detail', orderId],
    queryFn: () => getWorkOrder(client, orderId),
  })
}
