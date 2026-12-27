import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { type CostRow, nameKey } from './typed-costs'

const costNames = z.array(
  z.object({
    part: z.enum(['supply', 'other']),
    name: z.string(),
    price: z.number().nullable(),
  }),
)
export type CostName = z.infer<typeof costNames>[number]

export function useCostNames() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const names = useQuery({
    queryKey: ['product_costs', 'names', brand.id],
    queryFn: async () => {
      const { data, error } = await client.rpc('list_cost_names', { brand_id: brand.id })
      if (error) throw error
      return costNames.parse(data)
    },
  })
  return names.data ?? []
}

export function fillKnownPrice(row: CostRow, names: CostName[]): CostRow {
  if (row.price) return row
  const known = names.find(
    ({ part, name }) => nameKey(part, name) === nameKey(row.part, row.name),
  )
  return known?.price ? { ...row, price: String(known.price) } : row
}
