import type { ReactNode } from 'react'
import { ListResults } from './list-results'
import type { ListTable } from './list-table'
import { ListToolbar } from './list-toolbar'
import { SearchField } from './search-field'
import type { ListFilter } from './use-list-choices'
import { useListView } from './use-list-view'
import { type ListPage, useListedRows } from './use-listed-rows'
import { useRowChoices } from './use-row-choices'

type RecordRowsProps<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
> = {
  label: string
  searchLabel: string
  sorts: Partial<Record<Sort, string>>
  filters: ListFilter<FilterId>[]
  empty: string
  queryKey: string[]
  loadPage: (page: ListPage<Sort, FilterId>) => Promise<Row[]>
  table?: ListTable<Row, NoInfer<Sort>>
  action?: (rows: Row[]) => ReactNode
  children: (row: Row) => ReactNode
}

export function RecordRows<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
>({
  label,
  searchLabel,
  sorts,
  filters,
  empty,
  queryKey,
  loadPage,
  table,
  action,
  children,
}: RecordRowsProps<Row, Sort, FilterId>) {
  const choices = useRowChoices({ sorts: Object.keys(sorts) as Sort[], filters })
  const view = useListView()
  const list = useListedRows({ choices, filters, queryKey, loadPage })
  const hasTools = list.isNarrowed || list.isPlaceholderData || Boolean(list.rows?.length)

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {hasTools ? (
        <>
          <SearchField
            label={searchLabel}
            value={choices.search}
            onChange={choices.changeSearch}
          />
          <ListToolbar
            name={queryKey.join('-')}
            choices={choices}
            sorts={sorts}
            filters={filters}
            view={table ? view : null}
          />
        </>
      ) : null}
      {list.rows?.length ? action?.(list.rows) : null}
      <ListResults
        label={label}
        list={list}
        choices={choices}
        empty={empty}
        table={view.isTable ? table : null}
      >
        {children}
      </ListResults>
    </div>
  )
}
