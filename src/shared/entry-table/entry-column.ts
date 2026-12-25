import type { Directory } from './directory'
import type { EntryRow } from './entry-rows'
import type { NumberKind } from './typed-numbers'

type ColumnTexts = { id: string; label: string; headings: string[] }

export type ChoiceColumn = ColumnTexts & {
  kind: 'choice'
  directory: (row: EntryRow) => Directory | undefined
  carriesDown?: boolean
}
export type NumberColumn = ColumnTexts & {
  kind: NumberKind
  hint?: (row: EntryRow) => string | undefined
  unit?: (row: EntryRow) => string | undefined
  isClosed?: (row: EntryRow) => boolean
}
export type EntryColumn = ChoiceColumn | NumberColumn
