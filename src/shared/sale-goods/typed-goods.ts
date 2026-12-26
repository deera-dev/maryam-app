import { z } from 'zod'

const typedAmounts = z.record(z.string(), z.string())
const typedModel = z.object({
  sets: typedAmounts,
  leftOut: z.array(z.string()),
  pieces: typedAmounts,
  prices: typedAmounts,
})
const typedGoods = z.record(z.string(), typedModel)
const wholeNumber = /^\d{1,6}$/

export type TypedModel = z.infer<typeof typedModel>
export type TypedGoods = z.infer<typeof typedGoods>

export const nothingTyped: TypedModel = { sets: {}, leftOut: [], pieces: {}, prices: {} }

export function readTypedGoods(content: string): TypedGoods {
  try {
    return typedGoods.parse(JSON.parse(content))
  } catch {
    return {}
  }
}

export function readAmount(typed: string | undefined) {
  const amount = typed?.trim() ?? ''
  if (amount === '') return 0
  return wholeNumber.test(amount) ? Number(amount) : Number.NaN
}

export function typedAmountsOf({ sets, pieces }: TypedModel) {
  return [...Object.values(sets), ...Object.values(pieces)]
    .filter((typed) => typed.trim() !== '')
    .map(readAmount)
}

export function amountsIn(content: string) {
  return Object.values(readTypedGoods(content)).flatMap(typedAmountsOf)
}
