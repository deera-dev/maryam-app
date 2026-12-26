import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type Functions = Database['public']['Functions']

export async function recordPayment(
  client: AppClient,
  payment: Functions['record_order_payment']['Args'],
) {
  const { error } = await client.rpc('record_order_payment', payment)
  if (error) throw error
}

export async function recordRefund(
  client: AppClient,
  refund: Functions['record_order_refund']['Args'],
) {
  const { error } = await client.rpc('record_order_refund', refund)
  if (error) throw error
}

export async function payWithCredit(client: AppClient, orderId: string) {
  const { error } = await client.rpc('use_reseller_credit', { sales_order_id: orderId })
  if (error) throw error
}

export async function allowOverLimit(client: AppClient, orderId: string) {
  const { error } = await client.rpc('allow_over_debt_limit', { sales_order_id: orderId })
  if (error) throw error
}

export async function voidPayment(client: AppClient, paymentId: string, reason: string) {
  const { error } = await client.rpc('void_order_payment', {
    payment_id: paymentId,
    reason,
  })
  if (error) throw error
}
