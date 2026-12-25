import type { AppClient } from '@/lib/supabase'

export type ReceiptRow = {
  number: string
  maker_name: string | null
  maker_code: string | null
  quantity: number
  taken_on: string
  handed_in_on: string | null
  is_inspected: boolean
  passed: number
  rejected: number
  note: string | null
}
export type Receipt = {
  code: string
  cut_on: string
  cutter_name: string | null
  fabric_names: string | null
  sizes: { name: string; rows: ReceiptRow[] }[]
}

export async function getReceipt(client: AppClient, modelId: string) {
  const { data, error } = await client.rpc('get_production_receipt', {
    product_model_id: modelId,
  })
  if (error) throw error
  return data[0] as unknown as Receipt
}
