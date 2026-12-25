import type { QueryKey } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { cn } from '@/shared/cn'
import type { IconName } from '@/shared/icons/shapes'
import { messages } from '@/shared/messages'
import {
  cardClasses,
  cardListClasses,
  tileListClasses,
} from '@/shared/records/record-row'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { Button } from '@/shared/ui/button'
import { EmptyList } from './empty-list'
import { ActiveFilters, FilterSheet, SortSheet } from './list-tools'
import { MoreRows } from './more-rows'
import { RowSkeleton } from './row-skeleton'
import { SearchField } from './search-field'
import { type ChosenFilters, type ListFilter, useListChoices } from './use-list-choices'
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
  back?: ReactNode
  icon?: IconName
  searchLabel: string
  sorts: Partial<Record<Sort, string>>
  filters: ListFilter<FilterId>[]
  queryKey: QueryKey
  loadPage: (page: ListPage<Sort, FilterId>) => Promise<Row[]>
  empty: ReactNode
  action?: ReactNode
  top?: ReactNode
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
  back,
  icon,
  searchLabel,
  sorts,
  filters,
  queryKey,
  loadPage,
  empty,
  action,
  top,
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
        <ul
          aria-label={title}
          aria-busy={list.isPlaceholderData}
          className={isGrid ? tileListClasses : cardListClasses}
        >
          {rows.map((row) => (
            <li key={row.id} className={isGrid ? 'flex min-w-0' : cardClasses}>
              {children(row)}
            </li>
          ))}
        </ul>
      ) : null}
      <MoreRows {...list} />
    </section>
  )
}
