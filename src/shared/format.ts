const timeZone = 'Asia/Jakarta'
const recentDays = 6 * 24 * 60 * 60 * 1000

const dayFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone,
})

const weekdayFormat = new Intl.DateTimeFormat('id-ID', { weekday: 'long', timeZone })

const timeFormat = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone,
})

export function formatDay(value: string) {
  return dayFormat.format(new Date(value))
}

export function formatDayAndTime(value: string) {
  return `${formatDay(value)} ${timeFormat.format(new Date(value))}`
}

export function formatMoment(value: string, now = Date.now()) {
  const moment = new Date(value)
  if (now - moment.getTime() >= recentDays) return formatDayAndTime(value)
  return `${weekdayFormat.format(moment)} ${timeFormat.format(moment)}`
}
