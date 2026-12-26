import { createClient, type PostgrestError } from '@supabase/supabase-js'
import type { Database } from '../../src/lib/database.types'
import { password, signInAs, signUp } from '../../tests/api/staff'
import { runSql } from '../../tests/run-sql'
import { addSewer, addStock } from '../../tests/sample-brand'
import { env } from '../src/shared/config/env'
import { giveRoles } from './sample-user'

export type Maryam = ReturnType<typeof connect>

const connect = (token: string) =>
  createClient<Database>(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: token } },
  })

export async function openMaryam(subdomain: string) {
  const username = await signUp()
  giveRoles(username, subdomain, ['admin', 'finance'])
  runSql(`
    insert into public.staff_permissions (company_id, staff_id, brand_id, permission)
    select staff.company_id, staff.id, brands.id, 'void_transaction'
    from public.staff join public.brands on brands.subdomain = '${subdomain}'
    where staff.username = '${username}'
  `)
  const { token } = await signInAs(username, password)
  return connect(token)
}

export function addWorkshopFloor(subdomain: string) {
  addStock(subdomain)
  addSewer(subdomain)
  const ids = runSql(`
    select json_build_object(
      'brand', brands.id,
      'cutter', (select id from public.cutters where brand_id = brands.id),
      'fabric', (select id from public.fabrics where brand_id = brands.id),
      'midi', (select id from public.sizes where brand_id = brands.id and name = 'Midi'),
      'black', (
        select colorways.id from public.fabric_colorways as colorways
        join public.colors on colors.id = colorways.color_id
        where colorways.brand_id = brands.id and colors.name = 'Hitam'
      ),
      'sewer', (select id from public.workers where brand_id = brands.id and does_sewing),
      'cash', (select id from public.cash_accounts where brand_id = brands.id),
      'fault', (select id from public.reject_reasons where brand_id = brands.id)
    ) from public.brands where subdomain = '${subdomain}'
  `)
  return JSON.parse(ids) as Record<
    'brand' | 'cutter' | 'fabric' | 'midi' | 'black' | 'sewer' | 'cash' | 'fault',
    string
  >
}

type Answer<Data> = { data: Data; error: PostgrestError | null }

export async function given<Data>(request: PromiseLike<Answer<Data>>) {
  const { data, error } = await request
  if (error) throw error
  return data as NonNullable<Data>
}

export async function refusedBy(request: PromiseLike<Answer<unknown>>) {
  return (await request).error?.code ?? 'accepted'
}
