import { z } from 'zod'

export type EntryRow = Record<string, string>
export type RowProblem = { text: string; isMissing: boolean }
export type RowProblems = Record<number, Record<string, RowProblem>>

export type ReportProblem = (column: string, text: string, isMissing?: boolean) => void

export const mostRows = 300

const keptRows = z.object({
  columns: z.array(z.string()),
  rows: z.array(z.array(z.string())),
})

export function readRows(content: string): EntryRow[] {
  try {
    const { columns, rows } = keptRows.parse(JSON.parse(content))
    return rows.map((cells) =>
      Object.fromEntries(columns.map((column, index) => [column, cells[index] ?? ''])),
    )
  } catch {
    return []
  }
}

export function writeRows(rows: EntryRow[]) {
  if (rows.every(isBlankRow)) return ''
  const columns = [...new Set(rows.flatMap((row) => Object.keys(row)))]
  return JSON.stringify({
    columns,
    rows: rows.map((row) => columns.map((column) => row[column] ?? '')),
  })
}

export function isBlankRow(row: EntryRow) {
  return Object.values(row).every((text) => text.trim() === '')
}

export function changeCell(
  rows: EntryRow[],
  place: number,
  column: string,
  text: string,
): EntryRow[] {
  const longer = [...rows]
  while (longer.length <= place) longer.push({})
  longer[place] = { ...longer[place], [column]: text }
  return longer
}

export function addProblem(
  problems: RowProblems,
  place: number,
  column: string,
  problem: RowProblem,
) {
  problems[place] = { ...problems[place], [column]: problem }
}
