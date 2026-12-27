import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import type { CostPart } from '../cost-requests'
import { type CostRow, isCloth, nameKey } from './typed-costs'

const costNames = z.array(
  z.object({
    part: z.enum(['fabric', 'lining', 'supply', 'other']),
    name: z.string(),
    price: z.number().nullable(),
    unit: z.enum(['yard', 'panel']).nullable(),
  }),
)
export type CostName = z.infer<typeof costNames>[number]
const unknownYet: CostName[] = []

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
  return names.data ?? unknownYet
}

const cloth: CostPart[] = ['lining', 'fabric']

export function namesFor(part: CostPart, names: CostName[]) {
  const parts = part === 'lining' ? cloth : [part]
  return parts.flatMap((wanted) => names.filter((known) => known.part === wanted))
}

export function fillKnownPrice(row: CostRow, names: CostName[]): CostRow {
  const known = namesFor(row.part, names).find(
    ({ name }) => nameKey('', name) === nameKey('', row.name),
  )
  if (!isCloth(row)) {
    return row.price || !known?.price ? row : { ...row, price: String(known.price) }
  }
  const price = String(known?.price ?? '')
  return {
    ...row,
    known: price,
    ...(!row.price || row.price === row.known ? { price } : {}),
    ...(known?.unit === 'panel' ? { unit: 'panel' } : {}),
    ...(known?.unit !== 'panel' && row.unit === 'panel' ? { unit: 'yard' } : {}),
  }
}
