import { useState } from 'react'
import type { ChosenFilters, ListFilter } from './use-list-choices'

type RowChoicesOptions<Sort extends string, FilterId extends string> = {
  sorts: readonly Sort[]
  filters: ListFilter<FilterId>[]
}

export function useRowChoices<Sort extends string, FilterId extends string>({
  sorts,
  filters,
}: RowChoicesOptions<Sort, FilterId>) {
  const [search, changeSearch] = useState('')
  const [sort, changeSort] = useState(sorts[0])
  const [kept, setKept] = useState<Partial<ChosenFilters<FilterId>>>({})
  const chosen = Object.fromEntries(
    filters.map(({ id }) => [id, kept[id] ?? []]),
  ) as ChosenFilters<FilterId>

  return {
    search,
    sort,
    chosen,
    changeSearch,
    changeSort,
    changeFilter: (id: FilterId, values: string[]) =>
      setKept((current) => ({ ...current, [id]: values })),
    clearFilters: () => setKept({}),
    clearAll: () => {
      setKept({})
      changeSearch('')
    },
  }
}
