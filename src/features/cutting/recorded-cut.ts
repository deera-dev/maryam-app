import type { RecordedCut } from './cutting-requests'
import type { CuttingInput } from './cutting-rules'
import type { UsedColorway, UsedFabric } from './used-fabrics'

const typeQuantity = (quantity: number) =>
  String(Number(quantity.toFixed(2))).replace('.', ',')

type Taken = RecordedCut['usages'][number]

function toUsedColorway(taken: Taken[]): UsedColorway {
  const total = taken.reduce((sum, { quantity }) => sum + quantity, 0)
  const lots = taken.map(({ lot_id, quantity }) => [lot_id, typeQuantity(quantity)])
  return {
    quantity: typeQuantity(total),
    lots: lots.length > 1 ? Object.fromEntries(lots) : null,
    pieces: '',
  }
}

function toUsedFabrics(usages: Taken[]): UsedFabric[] {
  return [...new Set(usages.map(({ fabric_id }) => fabric_id))].map((fabric_id) => {
    const taken = usages.filter((usage) => usage.fabric_id === fabric_id)
    const colorwayIds = [...new Set(taken.map(({ colorway_id }) => colorway_id))]
    return {
      fabric_id,
      unit: taken[0]?.unit ?? 'yard',
      for_pieces: '',
      colorways: Object.fromEntries(
        colorwayIds.map((id) => [
          id,
          toUsedColorway(taken.filter(({ colorway_id }) => colorway_id === id)),
        ]),
      ),
    }
  })
}

export function toCuttingInput(cut: RecordedCut): CuttingInput {
  return {
    cutter_id: cut.cutter_id,
    cut_on: cut.cut_on,
    fabrics: JSON.stringify(toUsedFabrics(cut.usages)),
    main_fabric_id: cut.main_fabric_id,
    short_code: '',
    results: JSON.stringify(
      Object.fromEntries(
        cut.results.map(({ id, sizes }) => [
          id,
          Object.fromEntries(sizes.map((size) => [size.id, String(size.quantity)])),
        ]),
      ),
    ),
    spreads: String(cut.spreads ?? ''),
    own_rate: String(cut.own_rate ?? ''),
    note: cut.note ?? '',
    reason: '',
  }
}
