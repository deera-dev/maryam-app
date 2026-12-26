import { today } from '@/shared/format'

const dayName = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

export function nameDay(day: string) {
  return dayName.format(new Date(day))
}

export function moveDay(day: string, days: number) {
  const moved = new Date(day)
  moved.setUTCDate(moved.getUTCDate() + days)
  return moved.toISOString().slice(0, 10)
}

export function readSummarySearch({ day }: Record<string, unknown>): { day?: string } {
  return typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) ? { day } : {}
}

export function dayToShow(day: string | undefined) {
  const latest = today()
  if (!day || Number.isNaN(Date.parse(day)) || day > latest) return latest
  return day
}
