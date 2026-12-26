import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type Functions = Database['public']['Functions']
type Found = Functions['find_customers']['Returns'][number]
type Opened = Functions['get_customer']['Returns'][number]
type EmptyColumn =
  | 'phone'
  | 'address'
  | 'first_bought_on'
  | 'last_bought_on'
  | 'created_by_name'
  | 'archived_at'

const resellerRules = z.array(
  z.object({ id: z.string(), name: z.string(), region: z.string() }),
)
const entryRules = z.array(
  z.object({
    id: z.string(),
    name: z.string(),
    phone: z.string().nullable(),
    address: z.string().nullable(),
    purchases: z.number(),
  }),
)

export type KnownCustomer = Omit<Found, 'phone' | 'phone_ending' | 'address'> & {
  phone: string | null
  phone_ending: string | null
  address: string | null
}
export type MergedEntry = z.infer<typeof entryRules>[number]
export type Customer = Omit<Opened, EmptyColumn | 'resellers' | 'merged_entries'> & {
  [Column in EmptyColumn]: string | null
} & {
  resellers: z.infer<typeof resellerRules>
  merged_entries: MergedEntry[]
}

export async function findCustomers(
  client: AppClient,
  brandId: string,
  typed: string,
): Promise<KnownCustomer[]> {
  const { data, error } = await client.rpc('find_customers', { brand_id: brandId, typed })
  if (error) throw error
  return data
}

export async function getCustomer(
  client: AppClient,
  customerId: string,
): Promise<Customer | null> {
  const { data, error } = await client
    .rpc('get_customer', { customer_id: customerId })
    .maybeSingle()
  if (error) throw error
  return (
    data && {
      ...data,
      resellers: resellerRules.parse(data.resellers),
      merged_entries: entryRules.parse(data.merged_entries),
    }
  )
}

export async function getBuyerId(
  client: AppClient,
  table: 'sales' | 'sales_orders',
  documentId: string,
) {
  const { data, error } = await client
    .from(table)
    .select('customer_id')
    .eq('id', documentId)
    .maybeSingle()
  if (error) throw error
  return data?.customer_id ?? null
}

export async function listRegions(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('list_reseller_regions', { brand_id: brandId })
  if (error) throw error
  return data
}
