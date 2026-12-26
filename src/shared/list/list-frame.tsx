import type { QueryKey } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { IconName } from '@/shared/icons/shapes'
import type { PageAction } from '@/shared/page-actions'
import { ScreenHeader } from '@/shared/screen-header'
import { DownloadList } from './download-list'
import { type ListFile, loadEveryRow } from './list-file'
import { ListResults } from './list-results'
import type { ListTable } from './list-table'
import { ListToolbar } from './list-toolbar'
import { SearchField } from './search-field'
import type { ListFilter } from './use-list-choices'
import { useListView } from './use-list-view'
import { type ListChoices, type ListPage, useListedRows } from './use-listed-rows'

export type ListFrameProps<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
> = {
  choices: ListChoices<Sort, FilterId>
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
  rareAction?: PageAction | null
  tools?: ReactNode
  top?: ReactNode
  above?: (rows: Row[]) => ReactNode
  table?: ListTable<Row, NoInfer<Sort>>
  file?: ListFile<Row>
  isGrid?: boolean
  children: (row: Row) => ReactNode
}

export function ListFrame<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
>({
  choices,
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
  rareAction,
  tools,
  top,
  above,
  table,
  file,
  isGrid = false,
  children,
}: ListFrameProps<Row, Sort, FilterId>) {
  const view = useListView()
  const list = useListedRows({ choices, filters, queryKey, loadPage })

  return (
    <section className="flex flex-col gap-4 pb-44 lg:pb-6">
      <ScreenHeader
        title={title}
        back={back}
        holdsSearch
        action={action}
        rareAction={rareAction}
      />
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
        tools={
          <>
            {tools}
            {file && list.rows && list.rows.length > 0 ? (
              <DownloadList
                file={file}
                loadRows={() =>
                  loadEveryRow(loadPage, {
                    search: choices.search,
                    sort: choices.sort as Sort,
                    chosen: choices.chosen,
                  })
                }
              />
            ) : null}
          </>
        }
      />
      {above && list.rows ? above(list.rows) : null}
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
