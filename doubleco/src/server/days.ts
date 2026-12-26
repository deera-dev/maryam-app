const jakarta = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' })

export const today = (now = new Date()) => jakarta.format(now)

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export const weekday = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay()

export const saturdayOf = (day: string) => addDays(day, (6 - weekday(day) + 7) % 7)

export const earliest = (...days: string[]) => days.toSorted()[0] ?? today()
