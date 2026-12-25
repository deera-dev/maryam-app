import { plainText } from '@/shared/entry-table/directory'
import {
  addProblem,
  type EntryRow,
  isBlankRow,
  type ReportProblem,
  type RowProblems,
  readRows,
} from '@/shared/entry-table/entry-rows'
import type { MissingItem } from '@/shared/entry-table/missing-panel'
import { messages } from '@/shared/messages'
import { checkCutDate, findCode, type NewColors, type OldCodes } from './old-codes'
import type { OpeningDirectory, StockedModel } from './opening-sheet'

const texts = messages.openingStock
const wholeNumber = /^\d{1,6}$/

type Piece = {
  colorway_id?: string
  color_id?: string
  size_id: string
  quantity: number
}
type OpeningContext = {
  directory: OpeningDirectory
  oldCodes: OldCodes
  newColors: NewColors
  locationId: string
}

export function readOpenings(content: string, context: OpeningContext) {
  const { directory, oldCodes, newColors, locationId } = context
  const problems: RowProblems = {}
  const openings = new Map<string, Map<string, Piece>>()
  const missingCodes = new Map<string, MissingItem>()
  const missingColors = new Map<string, MissingItem>()
  const usedCodes = new Set<string>()
  const usedColors = new Set<string>()
  const checkedPlaces = new Set<string>()
  let skipped = 0

  function readModel(typed: string, report: ReportProblem) {
    const { model, old, oldKey, problem } = findCode(typed, directory)
    if (!typed.trim()) report('model', messages.check.choose, true)
    else if (model?.openedAt.includes(locationId) && !checkedPlaces.has(model.id)) {
      checkedPlaces.add(model.id)
      report('model', texts.alreadyThere)
    } else if (!model && old && oldCodes[oldKey]) usedCodes.add(oldKey)
    else if (!model) {
      report('model', problem)
      if (old) missingCodes.set(oldKey, { key: oldKey, label: old.code })
    }
    return { model, old, id: model?.id ?? (old && oldCodes[oldKey]?.id) }
  }

  function readColor(
    typed: string,
    model: StockedModel | undefined,
    report: ReportProblem,
  ) {
    if (!typed.trim()) {
      report('color', messages.check.choose, true)
      return undefined
    }
    if (model?.isCut) {
      const colorway = model.colorways.find(typed)
      if (!colorway) report('color', texts.notCut)
      return colorway && { ids: { colorway_id: colorway.id }, sizeIds: colorway.sizeIds }
    }
    const key = plainText(typed)
    const known = directory.colors.find(typed)
    const color = known ?? newColors[key]
    if (!color) {
      missingColors.set(key, { key, label: typed.trim() })
      report('color', messages.entryTable.unknown)
      return undefined
    }
    if (!known) usedColors.add(key)
    return { ids: { color_id: color.id }, sizeIds: directory.sizes.map(({ id }) => id) }
  }

  function readRow(row: EntryRow, report: ReportProblem) {
    const filled = directory.sizes.flatMap(({ id }) => {
      const typed = (row[id] ?? '').trim()
      if (typed === '' || /^0+$/.test(typed)) return []
      if (!wholeNumber.test(typed)) report(id, messages.cutting.checkPieces)
      return [{ size_id: id, quantity: wholeNumber.test(typed) ? Number(typed) : 0 }]
    })
    if (filled.length === 0) skipped += 1
    const { model, old, id } = readModel(row.model ?? '', report)
    if (!model && !old) return
    const color = readColor(row.color ?? '', model, report)
    if (!color || !id) return
    const pieces = openings.get(id) ?? new Map<string, Piece>()
    for (const { size_id, quantity } of filled) {
      if (!color.sizeIds.includes(size_id)) {
        report(size_id, texts.noItem)
        continue
      }
      const key = `${Object.values(color.ids)}|${size_id}`
      const before = pieces.get(key)?.quantity ?? 0
      pieces.set(key, { ...color.ids, size_id, quantity: before + quantity })
    }
    if (pieces.size > 0) openings.set(id, pieces)
  }

  readRows(content).forEach((row, place) => {
    if (isBlankRow(row)) return
    const isEmpty = directory.sizes.every(({ id }) => !row[id]?.trim())
    readRow(row, (column, text, isMissing = false) => {
      if (!(isEmpty && isMissing))
        addProblem(problems, place, column, { text, isMissing })
    })
  })

  const listed = [...openings].map(([product_model_id, pieces]) => ({
    product_model_id,
    pieces: [...pieces.values()],
  }))
  return {
    problems,
    openings: listed,
    skipped,
    total: listed
      .flatMap(({ pieces }) => pieces)
      .reduce((sum, { quantity }) => sum + quantity, 0),
    missingCodes: [...missingCodes.values()],
    missingColors: [...missingColors.values()],
    usedCodes: [...usedCodes],
    pastModels: [...usedCodes].flatMap((key) => {
      const known = oldCodes[key]
      const parts = known && findCode(known.code, directory).old?.parts
      return known && parts ? [{ id: known.id, ...parts, cut_on: known.cut_on }] : []
    }),
    newColors: [...usedColors].flatMap((key) => newColors[key] ?? []),
    isUndated: [...usedCodes].some((key) => checkCutDate(oldCodes[key]?.cut_on ?? '')),
  }
}

export type Openings = ReturnType<typeof readOpenings>
