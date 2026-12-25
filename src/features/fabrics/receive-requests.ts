import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/list-screen'
import { paymentOf } from '@/shared/purchases/purchase-rules'
import type { ReceiptLine } from './receipt-rows'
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

export async function previewReceipt(client: AppClient, lines: ReceiptLine[]) {
  const { data, error } = await client.rpc('preview_fabric_receipt', { lines }).single()
  if (error) throw error
  return data
}

export async function suggestShortCodes(
  client: AppClient,
  brandId: string,
  names: string[],
  taken: string[],
) {
  const { data, error } = await client.rpc('suggest_short_codes', {
    brand_id: brandId,
    names,
    taken,
  })
  if (error) throw error
  return data as (string | null)[]
}

export async function receiveFabrics(
  client: AppClient,
  ids: { brand_id: string; purchase_id: string },
  { cash_account_id, due_date, payment, ...values }: ReceiveOutput,
  draft: DraftKey,
) {
  const { purchased_on } = values
  const { error } = await client.rpc('receive_fabrics', {
    ...ids,
    ...values,
    ...paymentOf({ payment, cash_account_id, due_date, purchased_on }),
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
