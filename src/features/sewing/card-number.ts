const written = /(\d{4})\D*(\d{4,})$/

export function readCardPlace(text: string) {
  const [, period, place] = written.exec(text.trim()) ?? []
  return period && place ? `${period}-${place}` : null
}

export function isCardCode(text: string) {
  return /^[A-Z]{2,5}-\d{4}-\d{4,}$/.test(text.trim())
}
