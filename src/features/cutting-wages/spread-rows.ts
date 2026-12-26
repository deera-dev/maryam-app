import { mostSpreads } from '@/shared/cutting-rates'
import { createDirectory } from '@/shared/entry-table/directory'
import type { EntryColumn } from '@/shared/entry-table/entry-column'
import {
  addProblem,
  isBlankRow,
  type RowProblems,
  readRows,
  writeRows,
} from '@/shared/entry-table/entry-rows'
import { formatDay } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { TypedSpread, UnspreadCut } from './spread-requests'

const texts = messages.cuttingWage

export function cutDirectory(cuts: UnspreadCut[]) {
  return createDirectory(
    cuts.map(({ id, code, cutter_name, cut_on, pieces }) => ({
      id,
      label: code,
      detail: joinFacts([formatDay(cut_on), cutter_name, formatPieces(pieces)]),
      names: [code.replace(/[^\p{L}\p{N}]/gu, '')],
    })),
  )
}

export type CutDirectory = ReturnType<typeof cutDirectory>

export function spreadColumns(cuts: CutDirectory): EntryColumn[] {
  return [
    {
      id: 'model',
      label: messages.cutting.code,
      headings: ['Kode', 'Model', 'Kode produk'],
      kind: 'choice',
      directory: () => cuts,
      detail: ({ model = '' }) => cuts.find(model)?.detail,
    },
    {
      id: 'spreads',
      label: texts.fieldShort,
      headings: ['Gelaran', 'Gelar', 'Jumlah gelar'],
      kind: 'pieces',
    },
  ]
}

export function fillCodes(cuts: UnspreadCut[]) {
  return writeRows(cuts.map(({ code }) => ({ model: code, spreads: '' })))
}

export function readSpreads(content: string, directory: CutDirectory) {
  const problems: RowProblems = {}
  const cuts = new Map<string, TypedSpread>()
  readRows(content).forEach((row, place) => {
    if (isBlankRow(row) || !row.spreads) return
    const model = directory.find(row.model ?? '')
    const spreads = Number(row.spreads)
    const isRight = Number.isInteger(spreads) && spreads >= 1 && spreads <= mostSpreads
    const report = (column: string, text: string) =>
      addProblem(problems, place, column, { text, isMissing: false })
    if (!model) report('model', texts.unknownCut)
    if (!isRight) report('spreads', texts.checkSpreads)
    if (!model || !isRight) return
    const known = cuts.get(model.id)
    if (known && known.spreads !== spreads) report('spreads', texts.twice)
    cuts.set(model.id, { product_model_id: model.id, spreads })
  })
  return { problems, cuts: [...cuts.values()] }
}
