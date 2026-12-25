import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/list-screen'
import { paymentOf } from '@/shared/purchases/purchase-rules'
import type { BuyOutput } from './buy-rules'

type Enums = Database['public']['Enums']
type PurchaseFilter = 'dates' | 'suppliers' | 'payments' | 'statuses'

export async function listKnownSupplies(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('supplies')
    .select('id, name, code, unit, archived_at')
    .eq('brand_id', brandId)
    .order('name')
  if (error) throw error
  return data
}

export async function getLastSupplyPurchase(
  client: AppClient,
  brandId: string,
  supplyId: string,
) {
  const { data, error } = await client
    .rpc('get_last_supply_purchase', { brand_id: brandId, supply_id: supplyId })
    .maybeSingle()
  if (error) throw error
  return data as {
    supplier_id: string
    payment: Enums['purchase_payment']
    cash_account_id: string | null
  } | null
}

export async function buySupplies(
  client: AppClient,
  ids: { brand_id: string; purchase_id: string },
  { cash_account_id, due_date, payment, ...values }: BuyOutput,
  draft: DraftKey,
) {
  const { purchased_on } = values
  const { error } = await client.rpc('buy_supplies', {
    ...ids,
    ...values,
    ...paymentOf({ payment, cash_account_id, due_date, purchased_on }),
    ...draft,
  })
  if (error) throw error
}

export async function listSupplyPurchases(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['purchase_sort'], PurchaseFilter>,
) {
  const [purchased_from, purchased_until] = chosen.dates
  const { data, error } = await client.rpc('list_supply_purchases', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(purchased_from ? { purchased_from } : {}),
    ...(purchased_until ? { purchased_until } : {}),
    brand_id: brandId,
    only_supplier_ids: chosen.suppliers,
    only_payments: chosen.payments as Enums['purchase_payment'][],
    only_statuses: chosen.statuses as Enums['purchase_status'][],
  })
  if (error) throw error
  return data
}

export async function listPurchasesOfSupply(
  client: AppClient,
  brandId: string,
  supplyId: string,
  page: { after_id: string | undefined; page_size: number },
) {
  const { data, error } = await client.rpc('list_supply_purchases', {
    brand_id: brandId,
    only_supply_id: supplyId,
    page_size: page.page_size,
    ...(page.after_id ? { after_id: page.after_id } : {}),
  })
  if (error) throw error
  return data
}

export type SupplyPurchase = Awaited<ReturnType<typeof listSupplyPurchases>>[number]
