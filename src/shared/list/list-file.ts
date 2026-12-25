import { messages } from '@/shared/messages'
import type { downloadCsv } from '@/shared/print/csv'
import type { ListPage } from './use-listed-rows'

export type FileRows = Parameters<typeof downloadCsv>[1]
type Cell = FileRows[number][number]

export type ListFile<Row> = {
  name: string
  toRows: (rows: Row[]) => FileRows | Promise<FileRows>
}

export type FileColumn<Row> = [label: string, value: (row: Row) => Cell]

const mostPerPage = 100

export function fileRows<Row>(
  columns: FileColumn<NoInfer<Row>>[],
  rows: Row[],
): FileRows {
  return [
    columns.map(([label]) => label),
    ...rows.map((row) => columns.map(([, value]) => value(row))),
  ]
}

export function keepDigits(value: string | null | undefined) {
  return value ? `'${value}` : null
}

export function activeOrArchived({ archived_at }: { archived_at: string | null }) {
  const { in_use, archived } = messages.settings.status
  return archived_at ? archived : in_use
}

export async function loadEveryRow<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
>(
  loadPage: (page: ListPage<Sort, FilterId>) => Promise<Row[]>,
  choices: Pick<ListPage<Sort, FilterId>, 'search' | 'sort' | 'chosen'>,
): Promise<Row[]> {
  const rows = new Map<string, Row>()
  let after: string | undefined
  while (true) {
    const page = await loadPage({ ...choices, after_id: after, page_size: mostPerPage })
    for (const row of page) rows.set(row.id, row)
    const last = page.at(-1)?.id
    if (page.length < mostPerPage || last === after) return [...rows.values()]
    after = last
  }
}
