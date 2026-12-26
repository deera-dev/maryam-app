const monthNames = [
  ['jan', 'januari', 'january'],
  ['feb', 'februari', 'february', 'pebruari'],
  ['mar', 'maret', 'march'],
  ['apr', 'april'],
  ['mei', 'may'],
  ['jun', 'juni', 'june'],
  ['jul', 'juli', 'july'],
  ['agu', 'agt', 'ags', 'agustus', 'aug', 'august'],
  ['sep', 'sept', 'september'],
  ['okt', 'oktober', 'oct', 'october'],
  ['nov', 'november', 'nopember', 'nop'],
  ['des', 'desember', 'dec', 'december'],
]

const isoDate = /^(\d{4})-(\d{1,2})-(\d{1,2})$/
const slashDate = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/
const namedDate = /^(\d{1,2})[\s/.-]*([a-z]+)\.?[\s/.-]*(\d{4}|\d{2})$/i

function writeDay(year: number, month: number, day: number) {
  const date = new Date(Date.UTC(year, month - 1, day))
  const isReal = date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  return isReal ? date.toISOString().slice(0, 10) : null
}

const fullYear = (year: string) => Number(year) + (year.length === 2 ? 2000 : 0)

export const isDay = (text: string) => isoDate.test(text)

export function isMonthFirst(text: string) {
  const [, first, second] = slashDate.exec(text.trim()) ?? []
  return Number(first) <= 12 && Number(second) > 12
}

export function tidyDate(text: string) {
  const typed = text.trim()
  const [, isoYear, isoMonth, isoDay] = isoDate.exec(typed) ?? []
  if (isoYear) return writeDay(Number(isoYear), Number(isoMonth), Number(isoDay)) ?? typed
  const [, day, month, year] = slashDate.exec(typed) ?? []
  if (year) return writeDay(fullYear(year), Number(month), Number(day)) ?? typed
  const [, namedDay, name = '', namedYear] = namedDate.exec(typed) ?? []
  const place = monthNames.findIndex((names) => names.includes(name.toLowerCase()))
  if (!namedYear || place < 0) return typed
  return writeDay(fullYear(namedYear), place + 1, Number(namedDay)) ?? typed
}
