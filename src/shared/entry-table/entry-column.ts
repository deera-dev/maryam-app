import type { Directory } from './directory'
import type { EntryRow } from './entry-rows'
import type { NumberKind } from './typed-numbers'

type ColumnTexts = { id: string; label: string; headings: string[] }

export type ChoiceColumn = ColumnTexts & {
  kind: 'choice'
  directory: (row: EntryRow) => Directory | undefined
  carriesDown?: boolean
  isShort?: boolean
  isHalf?: boolean
  detail?: (row: EntryRow) => string | undefined
}
export type NumberColumn = ColumnTexts & {
  kind: NumberKind
  hint?: (row: EntryRow) => string | undefined
  unit?: (row: EntryRow) => string | undefined
  isClosed?: (row: EntryRow) => boolean
  detail?: (row: EntryRow) => string | undefined
  isLong?: boolean
  needsRoom?: boolean
  isHalf?: boolean
}
export type TextColumn = ColumnTexts & {
  kind: 'text' | 'date'
  mostLetters?: number
  isLong?: boolean
}
export type EntryColumn = ChoiceColumn | NumberColumn | TextColumn

export const isNumberColumn = (column: EntryColumn): column is NumberColumn =>
  column.kind === 'quantity' || column.kind === 'pieces' || column.kind === 'money'
