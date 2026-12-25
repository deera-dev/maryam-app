const timeZone = 'Asia/Jakarta'
const dayMs = 24 * 60 * 60 * 1000

function format(moment: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat('id-ID', { timeZone, ...options }).format(moment)
}

export function formatMoment(value: string, now = Date.now()) {
  const moment = new Date(value)
  const time = format(moment, { hour: '2-digit', minute: '2-digit' })
  const day =
    now - moment.getTime() < 6 * dayMs
      ? format(moment, { weekday: 'long' })
      : format(moment, { day: 'numeric', month: 'short', year: 'numeric' })
  return `${day} ${time}`
}
