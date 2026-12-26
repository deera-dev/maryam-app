import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { silentColumns } from '@/shared/history/silent-columns'
import { allHistoryTables } from './history-tables'

const types = readFileSync('src/lib/database.types.ts', 'utf8')
const publicTables = types
  .split(/^ {4}Tables: \{$/m)
  .at(-1)
  ?.split(/^ {4}Views: \{$/m)[0]
const notAudited = new Set(['audit_log', 'document_numbers'])
const describedInAnotherWay = new Set(['form_drafts'])
const neverShown = new Set(['product_items', 'supply_usage_lots'])

const tables = [
  ...(publicTables ?? '').matchAll(/^ {6}(\w+): \{\n {8}Row: \{\n(.*?)^ {8}\}$/gms),
].flatMap(([, name = '', row = '']) =>
  notAudited.has(name) || describedInAnotherWay.has(name) || neverShown.has(name)
    ? []
    : [[name, [...row.matchAll(/^ {10}(\w+): /gm)].map(([, column = '']) => column)]],
) as [string, string[]][]

it('reads the tables from the generated types', () => {
  expect(tables.length).toBeGreaterThan(70)
})

it.each(tables)('says every change of %s in plain words', (name, columns) => {
  const described = allHistoryTables[name]
  const known = [...Object.keys(described?.columns ?? {}), ...(described?.quiet ?? [])]
  expect(described).toBeDefined()
  expect(
    columns.filter((column) => !silentColumns.has(column) && !known.includes(column)),
  ).toEqual([])
})
