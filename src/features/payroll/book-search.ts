import { today } from '@/shared/format'
import { moveWeek, thisPayday } from './payday'

export type BookSearch = { worker?: string; from?: string; until?: string }

const dayValue = /^\d{4}-\d{2}-\d{2}$/
const usualWeeks = 26

export function readBookSearch(search: Record<string, unknown>): BookSearch {
  const day = (value: unknown) =>
    typeof value === 'string' && dayValue.test(value) ? value : undefined
  const from = day(search.from)
  const until = day(search.until)
  return {
    ...(typeof search.worker === 'string' ? { worker: search.worker } : {}),
    ...(from ? { from } : {}),
    ...(until ? { until } : {}),
  }
}

export function bookRange({ from, until }: BookSearch, day = today()) {
  const last = until ?? thisPayday(day)
  const first = from ?? moveWeek(thisPayday(last), -usualWeeks)
  return first <= last ? { from: first, until: last } : { from: last, until: first }
}
