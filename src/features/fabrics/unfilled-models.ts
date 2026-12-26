import { createDirectory } from '@/shared/entry-table/directory'
import { type EntryRow, mostRows } from '@/shared/entry-table/entry-rows'
import { type ModelChoice, modelChoice } from '@/shared/product-models/model-choices'
import type { UnfilledCuts } from './cut-fabric-requests'
import type { FabricChoice, FabricDirectory } from './fabric-directory'

export type UnfilledChoice = ModelChoice & UnfilledCuts['cuts'][number]

export function buildUnfilledModels({ cuts, stock }: UnfilledCuts) {
  return {
    ...createDirectory(
      cuts.map((cut): UnfilledChoice => ({ ...cut, ...modelChoice(cut) })),
    ),
    remaining: new Map(
      stock.map(({ colorway_id, remaining }) => [colorway_id, remaining]),
    ),
  }
}

export type UnfilledModels = ReturnType<typeof buildUnfilledModels>

export type CutFabricContext = { models: UnfilledModels; fabrics: FabricDirectory }

function stockedRows(fabric: FabricChoice, { remaining }: UnfilledModels): EntryRow[] {
  const stocked = fabric.colors.choices.filter(({ id }) => remaining.has(id))
  const colors = stocked.length > 0 ? stocked : [{ label: '' }]
  return colors.map(({ label }) => ({ fabric: fabric.label, color: label }))
}

export function rowsOfCut(
  cut: UnfilledChoice,
  { models, fabrics }: CutFabricContext,
): EntryRow[] {
  return [cut.main_fabric_id, ...cut.combination_ids].flatMap((fabricId) => {
    const fabric = fabrics.choices.find(({ id }) => id === fabricId)
    const rows = fabric ? stockedRows(fabric, models) : [{ fabric: '', color: '' }]
    return rows.map((row) => ({
      model: cut.label,
      ...row,
      quantity: '',
      pieces: '',
    }))
  })
}

export function findUnlisted(rows: EntryRow[], { models }: CutFabricContext) {
  const listed = new Set(rows.map(({ model = '' }) => models.find(model)?.id))
  return models.choices.filter(({ id }) => !listed.has(id))
}

export function addCuts(
  rows: EntryRow[],
  cuts: UnfilledChoice[],
  context: CutFabricContext,
) {
  const longer = [...rows]
  for (const cut of cuts) {
    const added = rowsOfCut(cut, context)
    if (longer.length + added.length > mostRows) break
    longer.push(...added)
  }
  return longer
}
