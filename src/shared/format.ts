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

const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })

export function formatNumber(value: number) {
  return numberFormat.format(value)
}

export function formatRupiah(value: number) {
  return `${value < 0 ? '-' : ''}Rp ${formatNumber(Math.abs(value))}`
}

const isoDayFormat = new Intl.DateTimeFormat('en-CA', { timeZone })

export function today() {
  return isoDayFormat.format(new Date())
}

export function formatTime(value: string) {
  return timeFormat.format(new Date(value))
}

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
