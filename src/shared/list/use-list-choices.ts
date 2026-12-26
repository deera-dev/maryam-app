import { useNavigate, useSearch } from '@tanstack/react-router'
import { useCallback, useState } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { useCurrentStaff } from '@/shared/current-staff'

export type ListFilter<FilterId extends string = string> = {
  id: FilterId
  label: string
  options: { value: string; label: string }[]
  isDates?: boolean
  isShownAbove?: boolean
}

export type ChosenFilters<FilterId extends string> = Record<FilterId, string[]>

type Kept = { sort?: unknown; filters?: Record<string, unknown> }

type ListSearch = { q?: string; status?: string; dates?: string }

export function readListSearch({
  q,
  status,
  dates,
}: Record<string, unknown>): ListSearch {
  return {
    ...(q ? { q: String(q) } : {}),
    ...(typeof status === 'string' ? { status } : {}),
    ...(typeof dates === 'string' ? { dates } : {}),
  }
}

const dateValue = /^$|^\d{4}-\d{2}-\d{2}$/

function keepKnown({ options, isDates }: ListFilter, values: unknown) {
  if (!Array.isArray(values)) return []
  if (isDates) {
    const isRange = values.length === 2 && values.every((value) => dateValue.test(value))
    return isRange && values.some(Boolean) ? (values as string[]) : []
  }
  return options.map(({ value }) => value).filter((value) => values.includes(value))
}

function readKept(key: string): Kept {
  try {
    const kept = JSON.parse(readFromDevice(key) ?? '{}')
    return typeof kept === 'object' && kept !== null ? kept : {}
  } catch {
    return {}
  }
}

type ListChoicesOptions<Sort extends string, FilterId extends string> = {
  screen: string
  sorts: readonly Sort[]
  filters: ListFilter<FilterId>[]
}

export function useListChoices<Sort extends string, FilterId extends string>({
  screen,
  sorts,
  filters,
}: ListChoicesOptions<Sort, FilterId>) {
  const { username } = useCurrentStaff()
  const key = `maryam-list:${username}:${screen}`
  const [kept, setKept] = useState(() => readKept(key))
  const navigate = useNavigate()
  const { q: search = '', status, dates }: ListSearch = useSearch({ strict: false })
  const isAsked = Boolean(status || dates)
  const asked: Record<string, unknown> | undefined = isAsked
    ? {
        statuses: status?.split(','),
        levels: status?.split(','),
        dates: dates?.split('..'),
      }
    : kept.filters

  const sort = sorts.find((option) => option === kept.sort) ?? sorts[0]
  const chosen = Object.fromEntries(
    filters.map((filter) => [filter.id, keepKnown(filter, asked?.[filter.id])]),
  ) as ChosenFilters<FilterId>

  function keep(next: Kept) {
    keepOnDevice(key, JSON.stringify(next))
    setKept(next)
  }

  function keepFilters(filters: Kept['filters'], q = search) {
    keep({ ...kept, filters: filters ?? {} })
    if (!isAsked && q === search) return
    navigate({
      to: '.',
      search: readListSearch({ q }),
      state: true,
      replace: true,
      resetScroll: false,
    })
  }

  const changeSearch = useCallback(
    (next: string) =>
      navigate({
        to: '.',
        search: readListSearch({ q: next, status, dates }),
        replace: true,
        resetScroll: false,
      }),
    [navigate, status, dates],
  )

  return {
    search,
    sort,
    chosen,
    changeSearch,
    changeSort: (next: Sort) => keep({ ...kept, sort: next }),
    changeFilter: (id: FilterId, values: string[]) =>
      keepFilters({ ...chosen, [id]: values }),
    clearFilters: () => keepFilters({}),
    clearAll: () => keepFilters({}, ''),
  }
}
