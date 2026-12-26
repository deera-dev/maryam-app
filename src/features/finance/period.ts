import { formatDay, today } from '@/shared/format'
import type { Period } from './cash-requests'

export type Step = 'day' | 'month'
export type PeriodSearch = { day?: string; month?: string }

const dayPattern = /^\d{4}-\d{2}-\d{2}$/
const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/

export function readPeriodSearch({ day, month }: Record<string, unknown>): PeriodSearch {
  if (typeof month === 'string' && monthPattern.test(month)) return { month }
  return typeof day === 'string' && dayPattern.test(day) ? { day } : {}
}

export function openPeriod({ day, month }: PeriodSearch) {
  return month
    ? { step: 'month' as const, at: month }
    : { step: 'day' as const, at: day ?? today() }
}

export function moveBy(step: Step, at: string, amount: number) {
  const date = new Date(`${step === 'month' ? `${at}-01` : at}T00:00:00Z`)
  if (step === 'month') date.setUTCMonth(date.getUTCMonth() + amount)
  else date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, step === 'month' ? 7 : 10)
}

export function daysOf(step: Step, at: string): Period {
  if (step === 'day') return { from_day: at, until_day: at }
  return {
    from_day: `${at}-01`,
    until_day: moveBy('day', `${moveBy('month', at, 1)}-01`, -1),
  }
}

export function currentPeriod(step: Step) {
  return today().slice(0, step === 'month' ? 7 : 10)
}

const monthFormat = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function describePeriod(step: Step, at: string) {
  return step === 'day' ? formatDay(at) : monthFormat.format(new Date(`${at}-01`))
}

export function searchOf(step: Step, at: string): PeriodSearch {
  return step === 'month' ? { month: at } : { day: at }
}
