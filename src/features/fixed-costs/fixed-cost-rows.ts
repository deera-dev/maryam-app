import {
  createDirectory,
  type Directory,
  plainText,
} from '@/shared/entry-table/directory'
import type { EntryColumn } from '@/shared/entry-table/entry-column'
import {
  addProblem,
  isBlankRow,
  type RowProblems,
  readRows,
  writeRows,
} from '@/shared/entry-table/entry-rows'
import { messages } from '@/shared/messages'
import type { CostLine } from './fixed-cost-requests'

const texts = messages.fixedCost
const productionId = 'production'
const most = { amount: 100_000_000, total: 1_000_000_000_000, pieces: 100_000_000 }

export type TypedCost = {
  name: string
  location_id: string | null
  amount: number | null
  yearly_total: number | null
  yearly_pieces: number | null
}

export function placesFor(stores: { id: string; name: string }[]) {
  return createDirectory([
    { id: productionId, label: texts.production, names: ['Gudang', 'Pabrik'] },
    ...stores.map(({ id, name }) => ({ id, label: name })),
  ])
}

export const yearKey = (total: unknown, pieces: unknown) => `${total}/${pieces}`

export function fixedCostColumns(
  places: Directory,
  amountOf: (key: string) => string | undefined,
): EntryColumn[] {
  return [
    {
      id: 'name',
      label: texts.name,
      headings: ['Nama', 'Biaya', 'Rincian', 'Keterangan'],
      kind: 'text',
      mostLetters: 60,
    },
    {
      id: 'place',
      label: texts.place,
      headings: ['Tempat', 'Toko', 'Lokasi'],
      kind: 'choice',
      directory: () => places,
    },
    {
      id: 'total',
      label: texts.yearlyTotal,
      headings: ['Setahun', 'Per tahun', 'Total per tahun', 'Tahun'],
      kind: 'money',
      isLong: true,
      isClosed: ({ each }) => Boolean(each),
    },
    {
      id: 'pieces',
      label: texts.yearlyPieces,
      headings: ['Pcs', 'Pcs per tahun', 'Perkiraan pcs', 'Asumsi pcs'],
      kind: 'pieces',
      isClosed: ({ each }) => Boolean(each),
    },
    {
      id: 'each',
      label: texts.each,
      headings: ['Harga', 'Biaya per pcs', 'Per satuan', 'Satuan', 'Jumlah'],
      kind: 'money',
      hint: ({ total, pieces }) => amountOf(yearKey(total, pieces)),
      isClosed: ({ total, pieces }) => Boolean(total || pieces),
    },
  ]
}

const readAmount = (text = '') => (/^\d+$/.test(text) ? Number(text) : 0)

export function readFixedCosts(content: string, places: Directory) {
  const problems: RowProblems = {}
  const lines: TypedCost[] = []
  const taken = new Set<string>()

  readRows(content).forEach((row, line) => {
    if (isBlankRow(row)) return
    const report = (column: string, text: string, isMissing = false) =>
      addProblem(problems, line, column, { text, isMissing })
    const name = (row.name ?? '').trim()
    const typedPlace = (row.place ?? '').trim()
    const place = typedPlace ? places.find(typedPlace)?.id : productionId
    const key = `${place}|${plainText(name)}`

    if (!name) report('name', texts.checkName, true)
    else if (taken.has(key)) report('name', texts.twice)
    taken.add(key)
    if (!place) report('place', messages.entryTable.unknown)

    const each = readAmount(row.each)
    const total = readAmount(row.total)
    const pieces = readAmount(row.pieces)
    const isYearly = Boolean(row.total || row.pieces)
    if (isYearly) {
      if (row.each) report('each', texts.checkOneWay)
      if (total < 1 || total > most.total) report('total', texts.checkTotal, !row.total)
      if (pieces < 1 || pieces > most.pieces) {
        report('pieces', texts.checkPieces, !row.pieces)
      }
    } else if (each < 1 || each > most.amount) {
      report('each', texts.checkAmount, !row.each)
    }

    if (!problems[line]) {
      lines.push({
        name,
        location_id: place === productionId ? null : (place ?? null),
        amount: isYearly ? null : each,
        yearly_total: isYearly ? total : null,
        yearly_pieces: isYearly ? pieces : null,
      })
    }
  })
  return { problems, lines }
}

export function writeFixedCosts(lines: CostLine[]) {
  return writeRows(
    lines.map(({ name, location_name, amount, yearly_total, yearly_pieces }) => ({
      name,
      place: location_name ?? texts.production,
      each: yearly_total === null ? String(amount) : '',
      total: String(yearly_total ?? ''),
      pieces: String(yearly_pieces ?? ''),
    })),
  )
}
