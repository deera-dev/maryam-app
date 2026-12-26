import { useQuery } from '@tanstack/react-query'
import type { AppRole, Me } from '@/features/auth/api/schema'
import { sessionKeys } from '@/features/auth/api/session'
import { type Brand, findBrand } from '@/server/brand'
import { read } from '@/server/database'
import { appErrorOf } from '@/server/rejection'
import { supabase } from '@/shared/lib/supabase'

export function roleIn(brand: Brand | null): AppRole | null {
  if (!brand) return null
  if (brand.is_owner) return 'owner'
  const has = (role: Brand['roles'][number]) => brand.roles.includes(role)
  if (has('admin') || has('sewing')) return 'production_head'
  if (has('finishing')) return 'finishing_head'
  if (has('fabric_warehouse')) return 'warehouse'
  return has('cutting') ? 'cutter' : null
}

async function loadMe(): Promise<Me> {
  const [account] = await read(supabase.rpc('my_account'))
  const brand = await findBrand()
  const role = roleIn(brand)
  return {
    id: account?.username ?? '',
    username: account?.username ?? '',
    displayName: account?.full_name || account?.username || '',
    role,
    hasAccess: account?.status === 'active' && role !== null,
    mustChangePassword: account?.must_change_password ?? false,
  }
}

export function useMe() {
  return useQuery({
    queryKey: sessionKeys.me,
    queryFn: () =>
      loadMe().catch((error: unknown) => {
        throw appErrorOf(error)
      }),
  })
}
