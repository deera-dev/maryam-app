import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { OptionalFacts } from '@/shared/purchases/purchase-columns'
import { paymentOf } from '@/shared/purchases/purchase-rules'
import type { BoughtLine } from './buy-rows'
import type { BuyOutput } from './buy-rules'
import type { NewSupply } from './new-supplies'

type Enums = Database['public']['Enums']
type PurchaseFilter = 'dates' | 'suppliers' | 'payments' | 'prices' | 'statuses'
type ListedRow =
  Database['public']['Functions']['list_supply_purchases']['Returns'][number]
export type SupplyPurchase = Omit<ListedRow, keyof OptionalFacts> & OptionalFacts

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
    payment: 'cash' | 'credit'
    cash_account_id: string | null
  } | null
}

export async function buySupplies(
  client: AppClient,
  ids: { brand_id: string; purchase_id: string },
  { cash_account_id, due_date, payment, lines, ...values }: BuyOutput,
  draft: DraftKey,
) {
  const { purchased_on } = values
  const { error } = await client.rpc('buy_supplies', {
    ...ids,
    ...values,
    lines: lines.map(({ price, ...line }) => ({ ...line, total_price: price })),
    ...paymentOf({ payment, cash_account_id, due_date, purchased_on }),
    ...draft,
  })
  if (error) throw error
}

type OpeningValues = {
  counted_on: string
  note: string
  lines: BoughtLine[]
  new_supplies: NewSupply[]
}

export async function recordOpeningSupplies(
  client: AppClient,
  ids: { brand_id: string; purchase_id: string },
  { lines, ...values }: OpeningValues,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_opening_supplies', {
    ...ids,
    ...values,
    lines: lines.map(({ price, ...line }) => ({ ...line, unit_price: price })),
    ...draft,
  })
  if (error) throw error
}

export async function listOpenedSupplies(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('supply_lots')
    .select('supply_id, purchases!inner(payment, voided_at)')
    .eq('brand_id', brandId)
    .eq('purchases.payment', 'opening')
    .is('purchases.voided_at', null)
  if (error) throw error
  return new Set(data.map(({ supply_id }) => supply_id))
}

export async function listSupplyPurchases(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['purchase_sort'], PurchaseFilter>,
  supply: { only_supply_id?: string } = {},
): Promise<SupplyPurchase[]> {
  const [purchased_from, purchased_until] = chosen.dates
  const { data, error } = await client.rpc('list_supply_purchases', {
    ...page,
    ...supply,
    ...(after_id ? { after_id } : {}),
    ...(purchased_from ? { purchased_from } : {}),
    ...(purchased_until ? { purchased_until } : {}),
    brand_id: brandId,
    only_supplier_ids: chosen.suppliers,
    only_payments: chosen.payments as Enums['purchase_payment'][],
    only_statuses: chosen.statuses as Enums['purchase_status'][],
    only_unpriced: chosen.prices.length > 0,
  })
  if (error) throw error
  return data
}
