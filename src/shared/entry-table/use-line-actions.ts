import { useMemo } from 'react'
import { toast } from 'sonner'
import { messages } from '@/shared/messages'
import type { Choice } from './directory'
import type { EntryColumn } from './entry-column'
import type { LineActions } from './entry-line'
import {
  changeCell,
  type EntryRow,
  isBlankRow,
  mostRows,
  readRows,
  writeRows,
} from './entry-rows'
import { readPastedRows } from './pasted-table'

export type EntryValue = { read: () => string; write: (value: string) => void }

export type RowEvents = {
  onChoose?: (place: number, column: string, choice: Choice) => void
  onLeave?: (place: number, column: string) => void
}

function writeKnownNames(row: EntryRow, columns: EntryColumn[]) {
  const named = { ...row }
  for (const column of columns) {
    if (column.kind !== 'choice') continue
    const known = column.directory(named)?.find(named[column.id] ?? '')
    if (known) named[column.id] = known.label
  }
  return named
}

export function addPastedRows(
  { read, write }: EntryValue,
  columns: EntryColumn[],
  text: string,
  start?: { place: number; column: number },
) {
  const pasted = readPastedRows(text, columns, start?.column)
  const rows = readRows(read())
  while (rows.length > 0 && isBlankRow(rows.at(-1) ?? {})) rows.pop()
  const first = start ? Math.min(start.place, rows.length) : rows.length
  pasted.forEach((row, index) => {
    rows[first + index] = writeKnownNames({ ...rows[first + index], ...row }, columns)
  })
  if (rows.length > mostRows) {
    toast(messages.entryTable.tooMany.replace('{amount}', String(mostRows)))
    return
  }
  write(writeRows(rows))
}

export function useLineActions(
  value: EntryValue,
  columns: EntryColumn[],
  { onChoose, onLeave }: RowEvents,
) {
  return useMemo<LineActions>(() => {
    const { read, write } = value
    return {
      change: (place, column, text) =>
        write(writeRows(changeCell(readRows(read()), place, column, text))),
      choose: (place, column, choice) => onChoose?.(place, column, choice),
      leave: (place, column) => onLeave?.(place, column),
      remove: (place) =>
        write(writeRows(readRows(read()).filter((_, index) => index !== place))),
      paste: (place, column, text) => {
        const isOneCell = !/[\t\n]/.test(text.trim())
        const index = columns.findIndex(({ id }) => id === column)
        if (isOneCell && columns[index]?.kind === 'choice') return false
        addPastedRows(value, columns, text, { place, column: index })
        return true
      },
    }
  }, [value, columns, onChoose, onLeave])
}
