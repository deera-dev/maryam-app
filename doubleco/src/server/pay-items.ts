import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import { read } from './database'

const itemSchema = z.object({
  line_id: z.string(),
  kind: z.string(),
  id: z.string(),
  day: z.string(),
  title: z.string().nullable(),
  quantity: z.number().nullable(),
  amount: z.number(),
  level: z.enum(['easy', 'medium', 'hard']).nullable(),
  handed_in_on: z.string().nullable(),
  is_incomplete: z.boolean().nullable(),
  code: z.string().nullable(),
  size_name: z.string().nullable(),
})

export type PayItem = z.infer<typeof itemSchema>

export async function listPayItems(payOn: string): Promise<PayItem[]> {
  const items = await read(
    supabase.rpc('list_doubleco_pay_items', {
      brand_id: await brandId(),
      pays_on: payOn,
    }),
  )
  return z.array(itemSchema).parse(items)
}

const samplePattern = /^Sampel (\d+) x (100|50)\.000$/

export function countSamples(items: PayItem[]) {
  const samples = items.flatMap((item) => {
    const match = item.kind === 'addition' ? item.title?.match(samplePattern) : null
    return match
      ? [{ quantity: Number(match[1]), price: match[2], amount: item.amount }]
      : []
  })
  const pieces = (price: string) =>
    samples
      .filter((sample) => sample.price === price)
      .reduce((sum, sample) => sum + sample.quantity, 0)
  return {
    high: pieces('100'),
    low: pieces('50'),
    amount: samples.reduce((sum, sample) => sum + sample.amount, 0),
  }
}

const additionNames = { thr: 'THR', bonus: 'Bonus', other: 'Lainnya' } as const
export type AdditionKind = keyof typeof additionNames

export const additionReason = (kind: AdditionKind, notes: string | null) =>
  [additionNames[kind], notes].filter(Boolean).join(': ').slice(0, 200)

export const additionKinds = new Set<PayItem['kind']>(['addition', 'wage_correction'])
export const deductionKinds = new Set<PayItem['kind']>([
  'defect',
  'deduction',
  'cutting_deduction',
  'wage_correction_deduction',
])

export function readAddition(item: PayItem) {
  if (item.kind === 'wage_correction') {
    const notes = `Koreksi upah ${item.title}`
    return { id: item.id, kind: 'other' as const, amount: item.amount, notes }
  }
  const title = item.title ?? ''
  const kinds = Object.keys(additionNames) as AdditionKind[]
  const kind = kinds.find(
    (known) =>
      title === additionNames[known] || title.startsWith(`${additionNames[known]}: `),
  )
  const notes = kind ? title.slice(additionNames[kind].length + 2) : title
  return { id: item.id, kind: kind ?? 'other', amount: item.amount, notes: notes || null }
}

export const isSample = (item: PayItem) => samplePattern.test(item.title ?? '')
