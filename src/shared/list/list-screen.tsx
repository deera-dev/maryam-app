import type { QueryKey } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { cn } from '@/shared/cn'
import type { IconName } from '@/shared/icons/shapes'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { Button } from '@/shared/ui/button'
import { EmptyList } from './empty-list'
import { ListRows } from './list-rows'
import type { ListTable } from './list-table'
import { ActiveFilters, FilterSheet, SortSheet } from './list-tools'
import { MoreRows } from './more-rows'
import { RowSkeleton } from './row-skeleton'
import { SearchField } from './search-field'
import { TableSwitch } from './table-switch'
import { type ChosenFilters, type ListFilter, useListChoices } from './use-list-choices'
import { useListView } from './use-list-view'
import { pageSize, useRows } from './use-rows'

const floatingClasses =
  'fixed right-(--gutter) bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-20 lg:static'

export type ListPage<Sort extends string, FilterId extends string> = {
  search: string
  sort: Sort
  chosen: ChosenFilters<FilterId>
  after_id: string | undefined
  page_size: number
}

type ListScreenProps<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
> = {
  screen: string
  title: string
  label?: string
  back?: ReactNode
  icon?: IconName
  searchLabel: string
  sorts: Partial<Record<Sort, string>>
  filters: ListFilter<FilterId>[]
  queryKey: QueryKey
  loadPage: (page: ListPage<Sort, FilterId>) => Promise<Row[]>
  empty: ReactNode
  action?: ReactNode
  tools?: ReactNode
  top?: ReactNode
  table?: ListTable<Row, NoInfer<Sort>>
  isGrid?: boolean
  children: (row: Row) => ReactNode
}

export function ListScreen<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
>({
  screen,
  title,
  label = title,
  back,
  icon,
  searchLabel,
  sorts,
  filters,
  queryKey,
  loadPage,
  empty,
  action,
  tools,
  top,
  table,
  isGrid = false,
  children,
}: ListScreenProps<Row, Sort, FilterId>) {
  const choices = useListChoices({
    screen,
    sorts: Object.keys(sorts) as Sort[],
    filters,
  })
  const { search, chosen, changeSearch, clearFilters } = choices
  const sort = choices.sort as Sort
  const { isTable, changeView } = useListView()
  const list = useRows<Row>({
    queryKey: [...queryKey, { search, sort, chosen }],
    loadPage: (afterId) =>
      loadPage({ search, sort, chosen, after_id: afterId, page_size: pageSize }),
  })
  const { rows } = list
  const narrowed = search !== '' || filters.some(({ id }) => chosen[id].length > 0)
  const filterProps = {
    filters,
    chosen,
    onChange: choices.changeFilter,
    onClear: clearFilters,
  }

  return (
    <section className={cn('flex flex-col gap-4 pb-6', action && 'pb-24 lg:pb-6')}>
      <ScreenHeader title={title} back={back} holdsSearch />
      <div className="mb-5">
        <SearchField label={searchLabel} value={search} onChange={changeSearch} />
      </div>
      {top}
      <div className="flex flex-wrap gap-2">
        <FilterSheet {...filterProps} />
        <SortSheet sorts={sorts} chosen={sort} onChange={choices.changeSort} />
        {table ? <TableSwitch isTable={isTable} onChange={changeView} /> : null}
        {tools}
      </div>
      <ActiveFilters {...filterProps} />
      {action ? <div className={floatingClasses}>{action}</div> : null}
      {rows === undefined && list.isError ? (
        <RetryMessage error={list.error} onRetry={() => list.refetch()} />
      ) : null}
      {rows === undefined && !list.isError ? <RowSkeleton isGrid={isGrid} /> : null}
      {rows?.length === 0 && narrowed ? (
        <div className="flex flex-col items-start gap-4 py-6">
          <p>{messages.list.nothing}</p>
          <Button
            variant="outline"
            onClick={() => {
              clearFilters()
              changeSearch('')
            }}
          >
            {messages.list.clear}
          </Button>
        </div>
      ) : null}
      {rows?.length === 0 && !narrowed ? (
        <EmptyList icon={icon}>{empty}</EmptyList>
      ) : null}
      {rows && rows.length > 0 ? (
        <ListRows
          label={label}
          rows={rows}
          isBusy={list.isPlaceholderData}
          table={isTable ? table : null}
          sort={sort}
          onSort={choices.changeSort}
          isGrid={isGrid}
        >
          {children}
        </ListRows>
      ) : null}
      <MoreRows {...list} />
    </section>
  )
}
