const written = /(\d{4})\D*(\d{4,})$/
const lastDigits = /^\d{1,6}$/

export function readCardPlace(text: string) {
  const [, period, place] = written.exec(text.trim()) ?? []
  return period && place ? `${period}-${place}` : null
}

export function readTypedNumber(text: string) {
  return lastDigits.test(text.trim()) ? text.trim() : readCardPlace(text)
}

export function isCardCode(text: string) {
  return /^[A-Z]{2,5}-\d{4}-\d{4,}$/.test(text.trim())
}
