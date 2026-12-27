import { z } from 'zod'
import { lengthUnits } from '@/shared/fabrics/fabric-length'

const fabricUnits = [...lengthUnits, 'panel'] as const
const wholeNumber = /^\d{1,6}$/

const usedColorway = z.object({
  quantity: z.string(),
  lots: z.record(z.string(), z.string()).nullable(),
  pieces: z.string().default(''),
})

const usedFabric = z.object({
  fabric_id: z.string(),
  unit: z.enum(fabricUnits),
  for_pieces: z.string().default(''),
  colorways: z.record(z.string(), usedColorway),
})

export type UsedColorway = z.infer<typeof usedColorway>
export type UsedFabric = z.infer<typeof usedFabric>

export const unusedColorway: UsedColorway = { quantity: '', lots: null, pieces: '' }
export const startFabric = (fabric_id: string): UsedFabric => ({
  fabric_id,
  unit: 'yard',
  for_pieces: '',
  colorways: {},
})

export function readUsedFabrics(content: string): UsedFabric[] {
  try {
    return z.array(usedFabric).parse(JSON.parse(content))
  } catch {
    return []
  }
}

export const isTyped = (typed: string) => typed.trim() !== ''

export const readWhole = (typed: string) =>
  wholeNumber.test(typed.trim()) ? Number(typed) : Number.NaN

export function isUsed({ quantity, lots }: UsedColorway) {
  return lots ? Object.values(lots).some(isTyped) : isTyped(quantity)
}
