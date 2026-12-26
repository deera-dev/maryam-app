const SATURDAY = 6

export interface PaydayInfo {
  payday: Date
  daysUntil: number
  workdayIndex: number | null
}

const isoDayOf = (date: Date) => date.getDay() || 7

export function paydayInfo(today: Date): PaydayInfo {
  const isoDay = isoDayOf(today)
  const daysUntil = (SATURDAY - isoDay + 7) % 7
  const payday = new Date(today)
  payday.setDate(today.getDate() + daysUntil)
  return {
    payday,
    daysUntil,
    workdayIndex: isoDay <= SATURDAY ? isoDay - 1 : null,
  }
}

export function greetingFor(now: Date): string {
  const hour = now.getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}

const longDate = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const shortDate = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

export const formatLongDate = (date: Date) => longDate.format(date)
export const formatShortDate = (date: Date) => shortDate.format(date)

export const workdays = [
  { key: 'senin', initial: 'S' },
  { key: 'selasa', initial: 'S' },
  { key: 'rabu', initial: 'R' },
  { key: 'kamis', initial: 'K' },
  { key: 'jumat', initial: 'J' },
  { key: 'sabtu', initial: 'S' },
] as const
