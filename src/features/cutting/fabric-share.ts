import { type Share, totalUse, toYards } from '@/shared/fabrics/fabric-length'
import { readQuantity } from '@/shared/purchases/purchase-rules'
import { isTyped, isUsed, readWhole, type UsedFabric } from './used-fabrics'

type Piece = { colorway_id: string; quantity: number }
type TypedCut = {
  fabrics: UsedFabric[]
  mainFabricId: string
  results: Piece[]
  isUncolored?: boolean | undefined
}

export type CutPieces = {
  mainFabricId: string
  total: number
  ofColorway: Map<string, number>
}

export const isShared = ({ for_pieces }: UsedFabric) => isTyped(for_pieces)

const sum = (amounts: number[]) =>
  amounts.reduce((total, amount) => total + (amount || 0), 0)

const usedColorways = ({ colorways }: UsedFabric) =>
  Object.keys(colorways).filter((id) => {
    const used = colorways[id]
    return used !== undefined && isUsed(used)
  })

function eachPiece(fabric: UsedFabric, pieces: number) {
  const typed = Object.values(fabric.colorways).map(({ quantity, lots }) =>
    lots ? sum(Object.values(lots).map(readQuantity)) : readQuantity(quantity),
  )
  const shared = isShared(fabric) ? readWhole(fabric.for_pieces) : pieces || 1
  return toYards(sum(typed), fabric.unit) / (shared || 1)
}

function findMain({ fabrics, results }: TypedCut) {
  if (!fabrics.some(isShared)) return ''
  const pieces = sum(results.map(({ quantity }) => quantity))
  const [main] = fabrics
    .map((fabric) => ({ id: fabric.fabric_id, used: eachPiece(fabric, pieces) }))
    .sort((one, other) => other.used - one.used)
  return main && main.used > 0 ? main.id : ''
}

export function countCut(typed: TypedCut): CutPieces {
  const mainFabricId = typed.mainFabricId || findMain(typed)
  const main = typed.fabrics.find(({ fabric_id }) => fabric_id === mainFabricId)
  const cut = main ? usedColorways(main) : []
  const results = typed.isUncolored
    ? typed.results
    : typed.results.filter(({ colorway_id }) => cut.includes(colorway_id))
  const ofColorway = new Map<string, number>()
  for (const { colorway_id, quantity } of results) {
    ofColorway.set(colorway_id, (ofColorway.get(colorway_id) ?? 0) + (quantity || 0))
  }
  return { mainFabricId, total: sum([...ofColorway.values()]), ofColorway }
}

export function needsUsedIn(fabric: UsedFabric, { mainFabricId }: CutPieces) {
  return (
    isShared(fabric) &&
    fabric.fabric_id !== mainFabricId &&
    usedColorways(fabric).length > 1
  )
}

export function shareOf(fabric: UsedFabric, colorwayId: string, cut: CutPieces): Share {
  const forPieces = readWhole(fabric.for_pieces)
  const isMain = fabric.fabric_id === cut.mainFabricId
  const typed = readWhole(fabric.colorways[colorwayId]?.pieces ?? '')
  const isOnly = usedColorways(fabric).length === 1
  const pieces =
    (isMain && cut.ofColorway.get(colorwayId)) ||
    (isOnly ? cut.total : isMain ? 0 : typed)
  return { forPieces: forPieces || 0, pieces: pieces || 0 }
}

export function quantityForAll(fabric: UsedFabric, colorwayId: string, cut: CutPieces) {
  if (!isShared(fabric)) return undefined
  const share = shareOf(fabric, colorwayId, cut)
  if (!share.forPieces || !share.pieces) return undefined
  return totalUse(readQuantity(fabric.colorways[colorwayId]?.quantity ?? ''), share)
}

export function isShareKnown(fabrics: UsedFabric[], cut: CutPieces) {
  return fabrics
    .filter(isShared)
    .every((fabric) =>
      usedColorways(fabric).every((id) => shareOf(fabric, id, cut).pieces > 0),
    )
}
