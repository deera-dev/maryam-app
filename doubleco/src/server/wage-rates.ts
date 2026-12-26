import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { category, day, defineAction } from './action'
import { brandId } from './brand'
import { type Enums, read, run } from './database'
import { today } from './days'
import { type Category, levelOf } from './levels'
import { Rejection } from './rejection'

type Rate = {
  id: string
  level: Enums['wage_level']
  amount: number
  effective_from: string
  sewing_workshop_id: string | null
}

export async function listRates(): Promise<Rate[]> {
  return read(
    supabase
      .from('wage_rates')
      .select('id, level, amount, effective_from, sewing_workshop_id')
      .eq('brand_id', await brandId())
      .order('effective_from', { ascending: false }),
  )
}

const categories: Category[] = ['S', 'M', 'L']

export function amountOn(rates: Rate[], wanted: Category, onDay: string) {
  const level = levelOf(wanted)
  return rates.find((rate) => rate.level === level && rate.effective_from <= onDay)
}

export const amountsOn = (rates: Rate[], onDay: string) => {
  const of = (wanted: Category) => amountOn(rates, wanted, onDay)?.amount ?? 0
  return { S: of('S'), M: of('M'), L: of('L') }
}

export function showRates(rates: Rate[]) {
  return categories.map((wanted) => {
    const history = rates.filter((rate) => rate.level === levelOf(wanted))
    const current = amountOn(rates, wanted, today())
    return {
      category: wanted,
      current: current
        ? { amount: current.amount, effectiveFrom: current.effective_from }
        : null,
      history: history.map((rate) => ({
        id: rate.id,
        amount: rate.amount,
        effectiveFrom: rate.effective_from,
        isFuture: rate.effective_from > today(),
        isCurrent: rate.id === current?.id,
      })),
    }
  })
}

export async function saveRates(
  amounts: Record<Category, number>,
  effectiveFrom: string,
  workshopId?: string,
) {
  if (categories.some((wanted) => amounts[wanted] < 1)) {
    throw new Rejection('EVERY_RATE_REQUIRED')
  }
  await run(
    supabase.rpc('save_wage_rates', {
      brand_id: await brandId(),
      effective_from: effectiveFrom,
      easy: amounts.S,
      medium: amounts.M,
      hard: amounts.L,
      ...(workshopId ? { sewing_workshop_id: workshopId } : {}),
    }),
  )
}

export const addWageRate = defineAction(
  z.object({ category, amount: z.number().int().min(1), effectiveFrom: day }),
  async (input) => {
    const own = (await listRates()).filter((rate) => rate.sewing_workshop_id === null)
    const amounts = amountsOn(own, input.effectiveFrom)
    await saveRates({ ...amounts, [input.category]: input.amount }, input.effectiveFrom)
    return { id: crypto.randomUUID() }
  },
)

export async function cancelRates(rateId: string) {
  const rate = (await listRates()).find(({ id }) => id === rateId)
  if (!rate) throw new Rejection('NOT_FOUND')
  await run(
    supabase.rpc('cancel_wage_rates', {
      brand_id: await brandId(),
      effective_from: rate.effective_from,
      ...(rate.sewing_workshop_id ? { sewing_workshop_id: rate.sewing_workshop_id } : {}),
    }),
  )
}
