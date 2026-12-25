import { today } from '@/shared/format'

const oneDay = 24 * 60 * 60 * 1000
const saturday = 6

function move(day: string, days: number) {
  return new Date(Date.parse(day) + days * oneDay).toISOString().slice(0, 10)
}

export function thisPayday(day = today()) {
  return move(day, (saturday - new Date(day).getUTCDay() + 7) % 7)
}

export function moveWeek(payday: string, weeks: number) {
  return move(payday, weeks * 7)
}

export function readPayday(value: string | undefined) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    return thisPayday()
  }
  return thisPayday(value)
}
