const dayFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Jakarta',
})

const timeFormat = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'Asia/Jakarta',
})

export function formatDay(value: string) {
  return dayFormat.format(new Date(value))
}

export function formatDayAndTime(value: string) {
  return `${formatDay(value)} ${timeFormat.format(new Date(value))}`
}
