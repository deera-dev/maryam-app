import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'

type Functions = Database['public']['Functions']
type Enums = Database['public']['Enums']

export type CustomerRow = Omit<
  Functions['list_customers']['Returns'][number],
  'phone' | 'address' | 'last_bought_on' | 'archived_at'
> & {
  phone: string | null
  address: string | null
  last_bought_on: string | null
  archived_at: string | null
}
export type CustomerFilter = 'channels' | 'regions' | 'unpaid' | 'statuses'

export async function listCustomers(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['customer_sort'], CustomerFilter>,
): Promise<CustomerRow[]> {
  const { data, error } = await client.rpc('list_customers', {
    ...page,
    ...(after_id ? { after_id } : {}),
    brand_id: brandId,
    only_channels: chosen.channels as Enums['customer_channel'][],
    only_regions: chosen.regions,
    only_statuses: chosen.statuses as Enums['master_status'][],
    only_unpaid: chosen.unpaid.length > 0,
  })
  if (error) throw error
  return data
}

export type PurchaseRow = Omit<
  Functions['list_customer_purchases']['Returns'][number],
  'order_status' | 'voided_at'
> & { order_status: Enums['sales_order_status'] | null; voided_at: string | null }
export type PurchaseFilter = 'kinds' | 'dates' | 'unpaid' | 'statuses'

export async function listPurchases(
  client: AppClient,
  customerId: string,
  {
    chosen,
    after_id,
    ...page
  }: ListPage<Enums['customer_purchase_sort'], PurchaseFilter>,
): Promise<PurchaseRow[]> {
  const [from, until] = chosen.dates
  const { data, error } = await client.rpc('list_customer_purchases', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(from ? { bought_from: from } : {}),
    ...(until ? { bought_until: until } : {}),
    customer_id: customerId,
    only_kinds: chosen.kinds as Enums['customer_purchase_kind'][],
    only_statuses: chosen.statuses as Enums['transaction_status'][],
    only_unpaid: chosen.unpaid.length > 0,
  })
  if (error) throw error
  return data
}

export async function saveCustomer(
  client: AppClient,
  customer: Omit<Functions['save_customer']['Args'], 'draft_id' | 'editing_key'>,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_customer', { ...customer, ...draft })
  if (error) throw error
}

export async function archiveCustomer(client: AppClient, id: string, archived: boolean) {
  const { error } = await client.rpc('set_customer_archived', {
    customer_id: id,
    archived,
  })
  if (error) throw error
}

export async function mergeCustomers(
  client: AppClient,
  keptId: string,
  mergedId: string,
) {
  const { data, error } = await client.rpc('merge_customers', {
    kept_id: keptId,
    merged_id: mergedId,
  })
  if (error) throw error
  return data
}

export async function separateCustomer(client: AppClient, customerId: string) {
  const { error } = await client.rpc('separate_customer', { customer_id: customerId })
  if (error) throw error
}
