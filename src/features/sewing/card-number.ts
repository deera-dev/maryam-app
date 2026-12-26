import { today } from '@/shared/format'

const written = /(\d{4})\D*(\d{4,})$/
const lastDigits = /^\d{1,4}$/

export function readCardPlace(text: string) {
  const [, period, place] = written.exec(text.trim()) ?? []
  return period && place ? `${period}-${place}` : null
}

export function readTypedPlace(text: string) {
  if (!lastDigits.test(text.trim())) return readCardPlace(text)
  const [year = '', month = ''] = today().split('-')
  return `${year.slice(2)}${month}-${text.trim().padStart(4, '0')}`
}

export function isCardCode(text: string) {
  return /^[A-Z]{2,5}-\d{4}-\d{4,}$/.test(text.trim())
}
