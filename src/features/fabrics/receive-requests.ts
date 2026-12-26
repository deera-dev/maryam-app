import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { ListPage } from '@/shared/list/use-listed-rows'
import type { OptionalFacts } from '@/shared/purchases/purchase-columns'
import { paymentOf } from '@/shared/purchases/purchase-rules'
import type { NewFabric } from './new-fabrics'
import type { ReceiptLine } from './receipt-rows'
import type { ReceiveOutput } from './receive-rules'

type Enums = Database['public']['Enums']
export type QuantityUnit = Enums['quantity_unit']
type LotFilter = 'dates' | 'suppliers' | 'payments' | 'prices' | 'stock' | 'statuses'
type ListedRow = Database['public']['Functions']['list_fabric_lots']['Returns'][number]
export type FabricLot = Omit<ListedRow, keyof OptionalFacts> & OptionalFacts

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
    payment: 'cash' | 'credit'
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

type OpeningValues = {
  counted_on: string
  note: string
  lines: ReceiptLine[]
  new_fabrics: NewFabric[]
}

export async function recordOpeningFabrics(
  client: AppClient,
  ids: { brand_id: string; purchase_id: string },
  { new_fabrics, ...values }: OpeningValues,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_opening_fabrics', {
    ...ids,
    ...values,
    new_fabrics: new_fabrics.map(({ supplier_id, ...fabric }) => ({
      ...fabric,
      supplier_id: supplier_id || null,
    })),
    ...draft,
  })
  if (error) throw error
}

export async function listOpenedColors(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('fabric_lots')
    .select('fabric_colorway_id, purchases!inner(payment, voided_at)')
    .eq('brand_id', brandId)
    .eq('purchases.payment', 'opening')
    .is('purchases.voided_at', null)
  if (error) throw error
  return new Set(data.map(({ fabric_colorway_id }) => fabric_colorway_id))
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
  fabric: { only_fabric_id?: string } = {},
): Promise<FabricLot[]> {
  const [purchased_from, purchased_until] = chosen.dates
  const { data, error } = await client.rpc('list_fabric_lots', {
    ...page,
    ...fabric,
    ...(after_id ? { after_id } : {}),
    ...(purchased_from ? { purchased_from } : {}),
    ...(purchased_until ? { purchased_until } : {}),
    brand_id: brandId,
    only_supplier_ids: chosen.suppliers,
    only_payments: chosen.payments as Enums['purchase_payment'][],
    only_stock: chosen.stock as Enums['stock_level'][],
    only_statuses: chosen.statuses as Enums['purchase_status'][],
    only_unpriced: chosen.prices.length > 0,
  })
  if (error) throw error
  return data
}
