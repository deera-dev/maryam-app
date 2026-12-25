import { z } from 'zod'
import { readQuantity } from '@/shared/purchases/purchase-rules'

const lengthUnits = ['yard', 'meter', 'centimeter', 'panel'] as const

const usedColorway = z.object({
  quantity: z.string(),
  lots: z.record(z.string(), z.string()).nullable(),
})

const usedFabric = z.object({
  fabric_id: z.string(),
  unit: z.enum(lengthUnits),
  colorways: z.record(z.string(), usedColorway),
})

export type UsedColorway = z.infer<typeof usedColorway>
export type UsedFabric = z.infer<typeof usedFabric>
export type LengthUnit = UsedFabric['unit']

export type FabricUsage = {
  colorway_id: string
  unit: LengthUnit
  quantity?: number
  lots?: { lot_id: string; quantity: number }[]
}

export function readUsedFabrics(content: string): UsedFabric[] {
  try {
    return z.array(usedFabric).parse(JSON.parse(content))
  } catch {
    return []
  }
}

const isTyped = (typed: string) => typed.trim() !== ''

function readLots(lots: Record<string, string>) {
  return Object.entries(lots)
    .filter(([, typed]) => isTyped(typed))
    .map(([lot_id, typed]) => ({ lot_id, quantity: readQuantity(typed) }))
}

export function isUsed({ quantity, lots }: UsedColorway) {
  return lots ? Object.values(lots).some(isTyped) : isTyped(quantity)
}

export function toUsages(fabrics: UsedFabric[], keepsChoosing = false): FabricUsage[] {
  return fabrics.flatMap(({ unit, colorways }) =>
    Object.entries(colorways)
      .filter(([, used]) => isUsed(used) || (keepsChoosing && used.lots !== null))
      .map(([colorway_id, { quantity, lots }]) => ({
        colorway_id,
        unit,
        ...(lots ? { lots: readLots(lots) } : { quantity: readQuantity(quantity) }),
      })),
  )
}

function quantitiesOf({ quantity = 0, lots }: FabricUsage) {
  return lots ? lots.map((lot) => lot.quantity) : [quantity]
}

export function isCounted(usages: FabricUsage[]) {
  return usages.flatMap(quantitiesOf).every((quantity) => quantity > 0)
}

export function hasWholePanels(usages: FabricUsage[]) {
  return usages
    .filter(({ unit }) => unit === 'panel')
    .flatMap(quantitiesOf)
    .every(Number.isInteger)
}
