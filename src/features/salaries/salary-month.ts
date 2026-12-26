import { today } from '@/shared/format'

const monthFormat = new Intl.DateTimeFormat('id-ID', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export function thisMonth(day = today()) {
  return `${day.slice(0, 7)}-01`
}

export function moveMonth(month: string, months: number) {
  const [year = 0, place = 1] = month.split('-').map(Number)
  return new Date(Date.UTC(year, place - 1 + months, 1)).toISOString().slice(0, 10)
}

export function readMonth(value: string | undefined) {
  if (!value || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) return null
  return `${value}-01`
}

export function monthInPath(month: string) {
  return month.slice(0, 7)
}

export function formatMonth(month: string) {
  return monthFormat.format(new Date(month))
}
