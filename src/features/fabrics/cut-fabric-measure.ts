import type { ReportProblem } from '@/shared/entry-table/entry-rows'
import type { LengthUnit } from '@/shared/fabrics/fabric-length'
import { formatQuantity } from '@/shared/fabrics/fabric-names'
import { messages } from '@/shared/messages'
import { takeFromStock } from './cut-fabric-use'
import type { FabricChoice } from './fabric-directory'
import type { CutFabricContext, UnfilledChoice } from './unfilled-models'

const texts = messages.cutFabric
const lengthTexts = messages.fabricLength

export type FilledRow = {
  cut: UnfilledChoice
  fabric: FabricChoice
  colorway_id: string
  quantity: number
  unit: LengthUnit
  forPieces: number | undefined
  typedPieces: string
  report: ReportProblem
}

export function measure(row: FilledRow, others: FilledRow[]) {
  const { cut, fabric, forPieces, typedPieces, quantity, unit, report } = row
  const isOnly = others.filter((other) => other.fabric.id === fabric.id).length === 1
  const pieces = Number(typedPieces || (isOnly ? cut.pieces : 0))
  const isKnown = Number.isInteger(pieces) && pieces > 0
  if (forPieces && !isKnown && (fabric.id !== cut.main_fabric_id || cut.is_handed_over)) {
    report('pieces', lengthTexts.usedInRow, !typedPieces)
  }
  const share = forPieces && isKnown ? { forPieces, pieces } : undefined
  const { total, inStock } = takeFromStock(quantity, unit, share)
  if (unit === 'panel' && !Number.isInteger(total)) {
    report('quantity', messages.receiveFabric.wholePanels)
  }
  return { ...row, total, inStock }
}

export type MeasuredRow = ReturnType<typeof measure>

export function checkStock(filled: MeasuredRow[], { models }: CutFabricContext) {
  const taken = new Map<string, number>()
  for (const { colorway_id, inStock, fabric, report } of filled) {
    const remaining = models.remaining.get(colorway_id) ?? 0
    const total = (taken.get(colorway_id) ?? 0) + inStock
    taken.set(colorway_id, total)
    if (total > remaining + 0.001) {
      report(
        'quantity',
        texts.notEnough.replace('{amount}', formatQuantity(remaining, fabric.unit)),
      )
    }
  }
}
