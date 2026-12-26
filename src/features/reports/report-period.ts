import { today } from '@/shared/format'
import { messages } from '@/shared/messages'

export type PeriodName = keyof typeof messages.report.periods
export type Days = [from: string, until: string]

const customPattern = /^(\d{4}-\d{2}-\d{2})?\.\.(\d{4}-\d{2}-\d{2})?$/

export function isPeriod(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    (value in messages.report.periods || (value !== '..' && customPattern.test(value)))
  )
}

function addDays(day: string, amount: number) {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + amount)
  return date.toISOString().slice(0, 10)
}

export function lastDayOf(month: string) {
  const [year = 0, number = 0] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10)
}

const namedPeriods: Record<PeriodName, (day: string) => Days | null> = {
  today: (day) => [day, day],
  yesterday: (day) => [addDays(day, -1), addDays(day, -1)],
  last_7_days: (day) => [addDays(day, -6), day],
  this_month: (day) => [`${day.slice(0, 7)}-01`, day],
  last_month: (day) => {
    const lastDay = addDays(`${day.slice(0, 7)}-01`, -1)
    return [`${lastDay.slice(0, 7)}-01`, lastDay]
  },
  this_year: (day) => [`${day.slice(0, 4)}-01-01`, day],
  all: () => null,
}

export function daysOf(period: string): Days | null {
  if (period in namedPeriods) return namedPeriods[period as PeriodName](today())
  const [from = '', until = ''] = period.split('..')
  return [from, until]
}

export function customPeriod([from = '', until = '']: string[]) {
  return from || until ? `${from}..${until}` : 'all'
}

export const oneDay = (day: string) => customPeriod([day, day])
export const oneMonth = (firstDay: string) =>
  customPeriod([firstDay, lastDayOf(firstDay.slice(0, 7))])
