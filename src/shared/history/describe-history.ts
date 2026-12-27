import type { Database } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { silentColumns } from './silent-columns'

type HistoryRow =
  Database['public']['Functions']['list_record_history']['Returns'][number]
type Values = Record<string, unknown>

export type HistoryEntry = Omit<
  HistoryRow,
  | 'before_data'
  | 'after_data'
  | 'names'
  | 'staff_name'
  | 'reason'
  | 'permission_granted_by'
> & {
  before_data: Values | null
  after_data: Values | null
  names: Record<string, string>
  staff_name: string | null
  reason: string | null
  permission_granted_by: string | null
}

export type ChangeEntry = Pick<
  HistoryEntry,
  'source_table' | 'action' | 'before_data' | 'after_data' | 'hidden_columns' | 'names'
>

type HistoryColumn = {
  label: string
  show?: (value: unknown) => string
  labelOnly?: boolean
  isOnlyChange?: boolean
}

export type HistoryTables = Record<
  string,
  {
    added: string
    removed: string
    columns: Record<string, HistoryColumn>
    isShort?: boolean
    voided?: string
    quiet?: string[]
  }
>

const wholeRecordActions: Partial<Record<HistoryEntry['action'], string>> = {
  archive: messages.history.archived,
  restore: messages.history.restored,
  void: messages.history.voided,
}

const recordId = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

function showValue(value: unknown, column: HistoryColumn, names: Record<string, string>) {
  if (value === null || value === undefined || value === '') return messages.history.empty
  if (column.show) return column.show(value)
  if (typeof value === 'boolean')
    return value ? messages.history.yes : messages.history.no
  const name = names[String(value)]
  if (name) return name
  return recordId.test(String(value)) ? messages.history.goneRecord : String(value)
}

function describeWhole(
  title: string,
  values: Values,
  entry: ChangeEntry,
  { columns, isShort = false }: HistoryTables[string],
) {
  const shown = Object.entries(columns)
    .filter(
      ([name, { isOnlyChange }]) =>
        !isOnlyChange && values[name] !== null && values[name] !== undefined,
    )
    .map(([name, column]) => ({
      column,
      value: showValue(values[name], column, entry.names),
    }))
  if (isShort) return [`${title}: ${shown.map(({ value }) => value).join(' · ')}`]
  const [only] = shown
  if (only && shown.length === 1 && Object.keys(columns).length === 1)
    return [`${title}: ${only.value}`]
  return [title, ...shown.map(({ column, value }) => `${column.label}: ${value}`)]
}

export function describeEntry(entry: ChangeEntry, tables: HistoryTables): string[] {
  const table = tables[entry.source_table]
  if (!table) return [messages.history.otherChange]
  const { before_data: before, after_data: after } = entry

  if (!before) return describeWhole(table.added, after ?? {}, entry, table)
  if (!after) return describeWhole(table.removed, before, entry, table)

  const lines: string[] = []
  const wholeRecord =
    (entry.action === 'void' && table.voided) || wholeRecordActions[entry.action]
  if (wholeRecord) lines.push(wholeRecord)
  const known = Object.entries(table.columns)
    .filter(([name]) => name in after && before[name] === after[name])
    .map(([name, column]) => `${showValue(after[name], column, entry.names)} · `)
    .join('')
  for (const [name, column] of Object.entries(table.columns)) {
    if (!(name in after) || before[name] === after[name]) continue
    if (column.labelOnly) {
      const isTakenBack = name.endsWith('_at') && after[name] === null
      lines.push(
        isTakenBack
          ? messages.history.takenBack.replace('{name}', column.label)
          : column.label,
      )
      continue
    }
    const values = [before[name], after[name]].map((value) =>
      showValue(value, column, entry.names),
    )
    lines.push(`${known}${column.label}: ${values.join(' → ')}`)
  }
  for (const name of entry.hidden_columns) {
    if (table.quiet?.includes(name)) continue
    const label = table.columns[name]?.label ?? messages.history.secret
    lines.push(messages.history.changed.replace('{name}', label))
  }
  const unknown = Object.keys(after).some(
    (name) =>
      !(name in table.columns) &&
      !silentColumns.has(name) &&
      !table.quiet?.includes(name) &&
      before[name] !== after[name],
  )
  if (unknown) lines.push(messages.history.otherChange)
  return lines
}

export function describeGroup(group: HistoryEntry[], tables: HistoryTables) {
  const hidden = new Set<string>()
  return group.flatMap((entry) =>
    describeEntry(entry, tables)
      .filter((line) => {
        if (!line.endsWith(messages.history.changed.replace('{name}', ''))) return true
        if (hidden.has(line)) return false
        hidden.add(line)
        return true
      })
      .map((line) => ({ id: `${entry.id}:${line}`, line })),
  )
}

export function groupEntries(entries: HistoryEntry[]) {
  const groups: HistoryEntry[][] = []
  for (const entry of entries) {
    const group = groups.at(-1)
    const last = group?.at(-1)
    if (
      last?.occurred_at === entry.occurred_at &&
      last.staff_name === entry.staff_name &&
      last.reason === entry.reason
    ) {
      group?.push(entry)
    } else {
      groups.push([entry])
    }
  }
  return groups
}
