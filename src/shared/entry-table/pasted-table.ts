import { plainText } from './directory'
import type { EntryColumn } from './entry-column'
import { type EntryRow, isBlankRow } from './entry-rows'
import { tidyNumber } from './typed-numbers'

const cellPattern = /(\t|\r?\n)(?:"((?:[^"]|"")*)"(?=\t|\r?\n|$)|([^\t\r\n]*))/g

export function splitCells(text: string): string[][] {
  const lines: string[][] = []
  for (const [, before, quoted, plain = ''] of `\n${text}`.matchAll(cellPattern)) {
    const cell = quoted === undefined ? plain : quoted.replaceAll('""', '"')
    if (before !== '\t') lines.push([])
    lines.at(-1)?.push(cell.replace(/\s+/g, ' ').trim())
  }
  return lines
}

function readHeadings(line: string[], columns: EntryColumn[]) {
  const found = line.map((cell) =>
    columns.find(({ label, headings }) =>
      [label, ...headings].some((heading) => plainText(heading) === plainText(cell)),
    ),
  )
  const matches = found.filter(Boolean).length
  const filled = line.filter((cell) => cell !== '').length
  return matches > 0 && (matches > 1 || matches === filled) ? found : null
}

export function readPastedRows(
  text: string,
  columns: EntryColumn[],
  firstColumn = 0,
): EntryRow[] {
  const [first = [], ...others] = splitCells(text)
  const headings = readHeadings(first, columns)
  const order = headings ?? columns.slice(firstColumn)
  const lines = headings ? others : [first, ...others]
  const rows: EntryRow[] = []

  for (const line of lines) {
    const row: EntryRow = {}
    order.forEach((column, index) => {
      const cell = line[index]
      if (!column || cell === undefined) return
      row[column.id] = column.kind === 'choice' ? cell : tidyNumber(column.kind, cell)
    })
    if (isBlankRow(row)) continue
    for (const column of columns) {
      const carries = column.kind === 'choice' && column.carriesDown
      const above = rows.at(-1)?.[column.id]
      if (carries && above && row[column.id] === '') row[column.id] = above
    }
    rows.push(row)
  }
  return rows
}
