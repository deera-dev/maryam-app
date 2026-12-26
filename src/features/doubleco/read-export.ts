import type { Json } from '@/lib/database.types'
import { messages } from '@/shared/messages'
import { readCsv } from './read-csv'

export type OldData = Record<string, Json[]>

const tables = [
  'tailors',
  'cmt_vendors',
  'wage_rates',
  'payroll_periods',
  'payroll_lines',
  'payroll_additions',
  'cash_advance_entries',
  'deduction_proposals',
  'sewing_cards',
  'inspections',
  'work_orders',
  'work_order_items',
  'work_order_sizes',
  'patterns',
  'fabrics',
  'cutters',
  'sizes',
]

function parse(value: unknown): unknown {
  return typeof value === 'string' && value.trim() !== ''
    ? JSON.parse(value)
    : value || null
}

function readRecords(text: string): Record<string, unknown>[] {
  const records = text.startsWith('[') ? JSON.parse(text) : readCsv(text)
  if (!Array.isArray(records)) throw new Error('Not a list of tables')
  return records
}

export function readExport(content: string): OldData {
  const text = content.replace(/^\uFEFF/, '').trim()
  let read: { name: string; count: number; rows: Json[] }[]
  try {
    read = readRecords(text).map(({ table_name, row_count, data }) => ({
      name: String(table_name),
      count: Number(row_count),
      rows: (parse(data) ?? []) as Json[],
    }))
  } catch {
    throw new Error(messages.doubleco.unreadable)
  }

  const wanted = tables.map((name) => read.find((table) => table.name === name))
  const missing = tables.filter((_, place) => !wanted[place])
  if (missing.length > 0) {
    throw new Error(messages.doubleco.missing.replace('{tables}', missing.join(', ')))
  }
  const cut = wanted.flatMap((table) =>
    table && table.count !== table.rows.length ? [table.name] : [],
  )
  if (cut.length > 0) {
    throw new Error(messages.doubleco.incomplete.replace('{tables}', cut.join(', ')))
  }
  return Object.fromEntries(
    wanted.flatMap((table) => (table ? [[table.name, table.rows]] : [])),
  )
}
