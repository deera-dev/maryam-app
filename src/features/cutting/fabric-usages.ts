import type { LengthUnit } from '@/shared/fabrics/fabric-length'
import { readQuantity } from '@/shared/purchases/purchase-rules'
import { type CutPieces, quantityForAll } from './fabric-share'
import { isTyped, isUsed, type UsedFabric } from './used-fabrics'

export type FabricUsage = {
  colorway_id: string
  unit: LengthUnit
  quantity?: number
  lots?: { lot_id: string; quantity: number }[]
}

function readLots(lots: Record<string, string>) {
  return Object.entries(lots)
    .filter(([, typed]) => isTyped(typed))
    .map(([lot_id, typed]) => ({ lot_id, quantity: readQuantity(typed) }))
}

export function toUsages(
  fabrics: UsedFabric[],
  { cut, keepsChoosing = false }: { cut?: CutPieces; keepsChoosing?: boolean } = {},
): FabricUsage[] {
  return fabrics.flatMap((fabric) =>
    Object.entries(fabric.colorways)
      .filter(([, used]) => isUsed(used) || (keepsChoosing && used.lots !== null))
      .map(([colorway_id, { quantity, lots }]) => ({
        colorway_id,
        unit: fabric.unit,
        ...(lots
          ? { lots: readLots(lots) }
          : {
              quantity:
                (cut && quantityForAll(fabric, colorway_id, cut)) ??
                readQuantity(quantity),
            }),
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
