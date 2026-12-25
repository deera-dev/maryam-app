import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/list-screen'
import { paymentOf } from '@/shared/purchases/purchase-rules'
import type { ReceiveOutput } from './receive-rules'

type Enums = Database['public']['Enums']
export type QuantityUnit = Enums['quantity_unit']
type LotFilter = 'dates' | 'suppliers' | 'payments' | 'stock' | 'statuses'

export async function getLastPurchase(
  client: AppClient,
  brandId: string,
  fabricId: string,
) {
  const { data, error } = await client
    .rpc('get_last_fabric_purchase', { brand_id: brandId, fabric_id: fabricId })
    .maybeSingle()
  if (error) throw error
  return data as {
    supplier_id: string
    payment: Enums['purchase_payment']
    cash_account_id: string | null
    unit_price: number | null
  } | null
}

export async function previewPurchase(
  client: AppClient,
  purchase: { quantities: number[]; unit: QuantityUnit; unit_price: number },
) {
  const { data, error } = await client.rpc('preview_fabric_purchase', purchase).single()
  if (error) throw error
  return data
}

export async function recordFabricPurchase(
  client: AppClient,
  ids: { brand_id: string; purchase_id: string },
  { cash_account_id, due_date, payment, ...values }: ReceiveOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_fabric_purchase', {
    ...ids,
    ...values,
    ...paymentOf({
      payment,
      cash_account_id,
      due_date,
      purchased_on: values.purchased_on,
    }),
    ...draft,
  })
  if (error) throw error
}

export async function listFabricLots(
  client: AppClient,
  brandId: string,
  { chosen, after_id, ...page }: ListPage<Enums['purchase_sort'], LotFilter>,
) {
  const [purchased_from, purchased_until] = chosen.dates
  const { data, error } = await client.rpc('list_fabric_lots', {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(purchased_from ? { purchased_from } : {}),
    ...(purchased_until ? { purchased_until } : {}),
    brand_id: brandId,
    only_supplier_ids: chosen.suppliers,
    only_payments: chosen.payments as Enums['purchase_payment'][],
    only_stock: chosen.stock as Enums['stock_level'][],
    only_statuses: chosen.statuses as Enums['purchase_status'][],
  })
  if (error) throw error
  return data
}

export async function listLotsOfFabric(
  client: AppClient,
  brandId: string,
  fabricId: string,
  page: { after_id: string | undefined; page_size: number },
) {
  const { data, error } = await client.rpc('list_fabric_lots', {
    brand_id: brandId,
    only_fabric_id: fabricId,
    page_size: page.page_size,
    ...(page.after_id ? { after_id: page.after_id } : {}),
  })
  if (error) throw error
  return data
}

export type FabricLot = Awaited<ReturnType<typeof listFabricLots>>[number]
