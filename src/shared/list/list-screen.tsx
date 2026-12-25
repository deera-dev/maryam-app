import type { QueryKey } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { cn } from '@/shared/cn'
import type { IconName } from '@/shared/icons/shapes'
import { ScreenHeader } from '@/shared/screen-header'
import { ListResults } from './list-results'
import type { ListTable } from './list-table'
import { ListToolbar } from './list-toolbar'
import { SearchField } from './search-field'
import { type ListFilter, useListChoices } from './use-list-choices'
import { useListView } from './use-list-view'
import { type ListPage, useListedRows } from './use-listed-rows'

const floatingClasses =
  'fixed right-(--gutter) bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-20 lg:static'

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
  const view = useListView()
  const list = useListedRows({ choices, filters, queryKey, loadPage })

  return (
    <section className={cn('flex flex-col gap-4 pb-6', action && 'pb-24 lg:pb-6')}>
      <ScreenHeader title={title} back={back} holdsSearch />
      <div className="mb-5">
        <SearchField
          label={searchLabel}
          value={choices.search}
          onChange={choices.changeSearch}
        />
      </div>
      {top}
      <ListToolbar
        choices={choices}
        sorts={sorts}
        filters={filters}
        view={table ? view : null}
        tools={tools}
      />
      {action ? <div className={floatingClasses}>{action}</div> : null}
      <ListResults
        label={title}
        icon={icon}
        list={list}
        choices={choices}
        empty={empty}
        table={view.isTable ? table : null}
        isGrid={isGrid}
      >
        {children}
      </ListResults>
    </section>
  )
}
