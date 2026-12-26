import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type Functions = Database['public']['Functions']
export type PayrollDay = Omit<
  Functions['list_payroll_days']['Returns'][number],
  'wage_payment_id'
> & { wage_payment_id: string | null }
export type PayrollExtra = Functions['list_payroll_extras']['Returns'][number]

export type PayrollCut = Functions['list_payroll_cuts']['Returns'][number]

export type BookWeek = {
  pays_on: string
  wage: number
  advance: number
  repayment: number
  balance: number
}
export type WorkerBook = Omit<
  Functions['list_worker_books']['Returns'][number],
  'weeks' | 'account_provider' | 'account_number' | 'account_holder'
> & {
  account_provider: string | null
  account_number: string | null
  account_holder: string | null
  weeks: BookWeek[]
}

export async function listPayrollDays(
  client: AppClient,
  brandId: string,
  payday: string,
): Promise<PayrollDay[]> {
  const { data, error } = await client.rpc('list_payroll_days', {
    brand_id: brandId,
    pays_on: payday,
  })
  if (error) throw error
  return data
}

export async function listPayrollExtras(
  client: AppClient,
  brandId: string,
  payday: string,
): Promise<PayrollExtra[]> {
  const { data, error } = await client.rpc('list_payroll_extras', {
    brand_id: brandId,
    pays_on: payday,
  })
  if (error) throw error
  return data
}

export async function listPayrollCuts(
  client: AppClient,
  brandId: string,
  payday: string,
): Promise<PayrollCut[]> {
  const { data, error } = await client.rpc('list_payroll_cuts', {
    brand_id: brandId,
    pays_on: payday,
  })
  if (error) throw error
  return data
}

export async function countUnpricedCuts(
  client: AppClient,
  brandId: string,
  payday: string,
) {
  const { data, error } = await client
    .rpc('count_unpriced_cuts', { brand_id: brandId, pays_on: payday })
    .single()
  if (error) throw error
  return data
}

type BookRange = { worker: string; from: string; until: string }

export async function listWorkerBooks(
  client: AppClient,
  brandId: string,
  { worker, from, until }: BookRange,
) {
  const { data, error } = await client.rpc('list_worker_books', {
    brand_id: brandId,
    first_day: from,
    last_day: until,
    ...(worker ? { only_worker_id: worker } : {}),
  })
  if (error) throw error
  return data as unknown as WorkerBook[]
}
