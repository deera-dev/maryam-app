import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { customPeriod, daysOf, isPeriod, oneMonth } from './report-period'
import { readReportSearch } from './report-search'

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2027-03-01T18:00:00Z') })
})
afterEach(() => {
  vi.useRealTimers()
})

it.each([
  ['today', ['2027-03-02', '2027-03-02']],
  ['yesterday', ['2027-03-01', '2027-03-01']],
  ['last_7_days', ['2027-02-24', '2027-03-02']],
  ['this_month', ['2027-03-01', '2027-03-02']],
  ['last_month', ['2027-02-01', '2027-02-28']],
  ['this_year', ['2027-01-01', '2027-03-02']],
  ['all', null],
  ['2026-12-05..', ['2026-12-05', '']],
])('knows the days of %s in Jakarta', (period, days) => {
  expect(daysOf(period)).toEqual(days)
})

it('writes a period of its own', () => {
  expect(customPeriod(['', ''])).toBe('all')
  expect(customPeriod(['2026-12-01', '2026-12-05'])).toBe('2026-12-01..2026-12-05')
  expect(oneMonth('2028-02-01')).toBe('2028-02-01..2028-02-29')
})

it('keeps only what it knows from an address', () => {
  expect(['..', 'tomorrow', '2026-1-1..', 5].some(isPeriod)).toBe(false)
  expect(
    readReportSearch({ period: 'tomorrow', of: '1; drop', about: 'x', q: 5 }),
  ).toEqual({
    q: '5',
  })
})
