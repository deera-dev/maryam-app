import type { QueryKey } from '@tanstack/react-query'
import type { ChosenFilters, ListFilter } from './use-list-choices'
import { pageSize, useRows } from './use-rows'

export type ListPage<Sort extends string, FilterId extends string> = {
  search: string
  sort: Sort
  chosen: ChosenFilters<FilterId>
  after_id: string | undefined
  page_size: number
}

export type ListChoices<Sort extends string, FilterId extends string> = {
  search: string
  sort: Sort | undefined
  chosen: ChosenFilters<FilterId>
  changeSearch: (search: string) => void
  changeSort: (sort: Sort) => void
  changeFilter: (id: FilterId, values: string[]) => void
  clearFilters: () => void
  clearAll: () => void
}

type ListedRowsOptions<Row, Sort extends string, FilterId extends string> = {
  choices: ListChoices<Sort, FilterId>
  filters: ListFilter<FilterId>[]
  queryKey: QueryKey
  loadPage: (page: ListPage<Sort, FilterId>) => Promise<Row[]>
}

export function useListedRows<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
>({ choices, filters, queryKey, loadPage }: ListedRowsOptions<Row, Sort, FilterId>) {
  const { search, chosen } = choices
  const sort = choices.sort as Sort
  const list = useRows<Row>({
    queryKey: [...queryKey, { search, sort, chosen }],
    loadPage: (afterId) =>
      loadPage({ search, sort, chosen, after_id: afterId, page_size: pageSize }),
  })
  const isNarrowed = search !== '' || filters.some(({ id }) => chosen[id].length > 0)
  return { ...list, isNarrowed }
}
