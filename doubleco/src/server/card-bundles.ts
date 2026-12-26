import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { read } from './database'
import { getOrder } from './orders'
import { Rejection } from './rejection'

export const bundle = z.object({
  size: z.string().trim().min(1).max(30),
  quantity: z.number().int().min(1).max(10_000),
})

export async function recordBundles(
  orderId: string,
  takenOn: string,
  bundles: z.infer<typeof bundle>[],
) {
  const numbers = await read(
    supabase.rpc('record_doubleco_bundles', {
      order_id: orderId,
      taken_on: takenOn,
      bundles,
    }),
  )
  return { numbers }
}

export async function issueUncarded(orderId: string, takenOn: string) {
  const order = await getOrder(orderId)
  const bundles = order.sizes
    .map((size) => ({ size: size.name, quantity: (size.cut ?? 0) - size.assigned }))
    .filter(({ quantity }) => quantity > 0)
  if (bundles.length === 0) throw new Rejection('CARDS_REQUIRED')
  return recordBundles(orderId, takenOn, bundles)
}
