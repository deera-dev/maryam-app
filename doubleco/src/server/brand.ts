import { queryClient } from '@/shared/lib/query-client'
import { supabase } from '@/shared/lib/supabase'
import { type Enums, read } from './database'
import { Rejection } from './rejection'

export type Brand = {
  id: string
  name: string
  is_owner: boolean
  roles: Enums['staff_role'][]
}

export const brandKey = ['auth', 'brand'] as const

async function loadBrand(): Promise<Brand | null> {
  const brands: Brand[] = await read(supabase.rpc('my_brands'))
  return brands[0] ?? null
}

export const findBrand = () =>
  queryClient.fetchQuery({
    queryKey: brandKey,
    queryFn: loadBrand,
    staleTime: Number.POSITIVE_INFINITY,
  })

export async function currentBrand(): Promise<Brand> {
  const brand = await findBrand()
  if (!brand) throw new Rejection('FORBIDDEN')
  return brand
}

export const brandId = async () => (await currentBrand()).id
