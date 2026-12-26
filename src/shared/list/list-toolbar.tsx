import type { ReactNode } from 'react'
import { ActiveFilters, FilterSheet, SortSheet } from './list-tools'
import { TableSwitch } from './table-switch'
import type { ListFilter } from './use-list-choices'
import type { useListView } from './use-list-view'
import type { ListChoices } from './use-listed-rows'

type ListToolbarProps<Sort extends string, FilterId extends string> = {
  name?: string
  choices: ListChoices<Sort, FilterId>
  sorts: Partial<Record<Sort, string>>
  filters: ListFilter<FilterId>[]
  view: ReturnType<typeof useListView> | null
  tools?: ReactNode
}

export function ListToolbar<Sort extends string, FilterId extends string>({
  name = 'list',
  choices,
  sorts,
  filters,
  view,
  tools,
}: ListToolbarProps<Sort, FilterId>) {
  const filterProps = {
    filters,
    chosen: choices.chosen,
    onChange: choices.changeFilter,
    onClear: choices.clearFilters,
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {filters.length > 0 ? (
          <FilterSheet name={`${name}-filter`} {...filterProps} />
        ) : null}
        <SortSheet
          name={`${name}-sort`}
          sorts={sorts}
          chosen={choices.sort as Sort}
          onChange={choices.changeSort}
        />
        {view ? <TableSwitch isTable={view.isTable} onChange={view.changeView} /> : null}
        {tools}
      </div>
      <ActiveFilters {...filterProps} />
    </>
  )
}
