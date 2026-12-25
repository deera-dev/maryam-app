export type NumberKind = 'quantity' | 'pieces' | 'money'

const groupedAmount = /^(\d{1,3}(?:([.,])\d{3}(?:\2\d{3})*)|\d+)(?:[.,](\d{1,2}))?$/
const groupedQuantity = /^(\d{1,3}(?:([.,])\d{3}(?:\2\d{3})*))(?!\2)[.,](\d{1,2})$/

const digitsOf = (text: string) => text.replace(/\D/g, '').replace(/^0+(?=\d)/, '')

function tidyMoney(text: string) {
  const amount = text.replace(/^rp\.?/i, '')
  const [, whole = '', , decimals = ''] = groupedAmount.exec(amount) ?? []
  return whole && Number(decimals) === 0 ? digitsOf(whole) : null
}

function tidyQuantity(text: string) {
  const amount = text.replace(/[a-z]+\.?$/i, '')
  const [, whole, , decimals] = groupedQuantity.exec(amount) ?? []
  if (whole) return `${digitsOf(whole)},${decimals}`
  return /^\d+([.,]\d+)?$/.test(amount) ? amount.replace('.', ',') : null
}

function tidyPieces(text: string) {
  const amount = text.replace(/[a-z]+\.?$/i, '').replace(/[.,]0{1,2}$/, '')
  return /^\d+$/.test(amount) ? digitsOf(amount) : null
}

const tidiers = { money: tidyMoney, quantity: tidyQuantity, pieces: tidyPieces }

export function tidyNumber(kind: NumberKind, text: string) {
  return tidiers[kind](text.replace(/\s/g, '')) ?? text.trim()
}
