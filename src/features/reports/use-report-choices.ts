import { useLocation, useNavigate, useSearch } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { useCurrentStaff } from '@/shared/current-staff'
import type { ListFilter } from '@/shared/list/use-list-choices'
import type { ListChoices } from '@/shared/list/use-listed-rows'
import { messages } from '@/shared/messages'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { customPeriod, daysOf } from './report-period'
import type { ReportFilter } from './report-requests'
import { type ReportChange, type ReportSearch, readReportSearch } from './report-search'
import { type Report, viewOf } from './report-types'

const texts = messages.report
const usualPeriod = 'this_month'
const everything: ReportChange = {
  period: 'all',
  place: undefined,
  of: undefined,
  about: undefined,
}

function readKept(key: string) {
  try {
    const kept = JSON.parse(readFromDevice(key) ?? '{}')
    return typeof kept === 'object' && kept !== null ? readReportSearch(kept) : {}
  } catch {
    return {}
  }
}

export function useReportChoices(report: Report) {
  const { username } = useCurrentStaff()
  const key = `maryam-report:${username}:${report.kind}`
  const [kept] = useState(() => readKept(key))
  const navigate = useNavigate()
  const asked: ReportSearch = useSearch({ strict: false })
  const places = useStockLocations()

  const isSheetOpen = useLocation({ select: ({ state }) => Boolean(state.overlay) })
  const [waiting, setWaiting] = useState<ReportSearch | null>(null)
  const search = waiting ?? (Object.keys(asked).length > 0 ? asked : kept)
  const latest = useRef(search)
  useEffect(() => {
    latest.current = search
  }, [search])

  const period = search.period ?? usualPeriod
  const view = viewOf(report, search.by)
  const sorts: Record<string, string> = {
    ...(view.isDated ? texts.daySorts : {}),
    ...(view.usualSort ? { [view.usualSort]: texts.inOrder } : {}),
    name: texts.nameSort,
    ...Object.fromEntries(
      [...view.columns, ...(view.moreSorts ?? [])].map(({ key: id, label }) => [
        id,
        texts.mostOf.replace('{name}', label),
      ]),
    ),
  }
  const usualSort = view.usualSort ?? (view.isDated ? 'newest' : view.main)
  const placeOptions = (places.data ?? []).map(({ id, name }) => ({
    value: id,
    label: name,
  }))
  const dates: ListFilter<ReportFilter> = {
    id: 'dates',
    label: texts.period,
    options: [],
    isDates: true,
    isShownAbove: true,
  }
  const filters: ListFilter<ReportFilter>[] = [
    ...(view.isNow ? [] : [dates]),
    ...(report.hasPlaces
      ? [{ id: 'places' as const, label: texts.place, options: placeOptions }]
      : []),
  ]

  const change = useCallback(
    (changed: ReportChange) => {
      const next = readReportSearch({ ...latest.current, ...changed })
      latest.current = next
      const { q, of, about, ...lasting } = next
      keepOnDevice(key, JSON.stringify(lasting))
      setWaiting(next)
    },
    [key],
  )
  useEffect(() => {
    if (isSheetOpen || !waiting) return
    navigate({
      to: '.',
      search: { ...waiting, period: waiting.period ?? usualPeriod },
      replace: true,
      resetScroll: false,
    }).then(() => setWaiting((now) => (now === waiting ? null : now)))
  }, [isSheetOpen, waiting, navigate])
  const changeSearch = useCallback(
    (q: string) => {
      if (q !== (latest.current.q ?? '')) change({ q })
    },
    [change],
  )

  const choices: ListChoices<string, ReportFilter> = {
    search: search.q ?? '',
    sort: search.sort && search.sort in sorts ? search.sort : usualSort,
    chosen: {
      dates: view.isNow ? [] : (daysOf(period) ?? []),
      places: report.hasPlaces
        ? (search.place?.split(',') ?? []).filter((id) => idPattern.test(id))
        : [],
    },
    changeSearch,
    changeSort: (sort) => change({ sort }),
    changeFilter: (id, values) =>
      change(
        id === 'dates' ? { period: customPeriod(values) } : { place: values.join(',') },
      ),
    clearFilters: () => change(everything),
    clearAll: () => change({ ...everything, q: undefined }),
  }

  return { search: { ...search, period }, view, choices, sorts, filters, change }
}

const idPattern = /^[0-9a-f-]{36}$/
