import { messages } from '@/shared/messages'

export const lengthUnits = ['yard', 'meter', 'centimeter'] as const
export type LengthUnit = (typeof lengthUnits)[number] | 'panel'

const centimetersInYard = 91.44
const lengthFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 })

export const lengthChoices = lengthUnits.map((value) => ({
  value,
  label: messages.receiveFabric.units[value],
}))

export function toYards(quantity: number, unit: LengthUnit, digits = 4) {
  if (unit === 'yard' || unit === 'panel') return quantity
  const centimeters = unit === 'meter' ? quantity * 100 : quantity
  return Number((centimeters / centimetersInYard).toFixed(digits))
}

export const formatLength = (quantity: number, unit: LengthUnit) =>
  `${lengthFormat.format(quantity)} ${messages.fabricLength.short[unit]}`

export function describeInYards(quantity: number, unit: LengthUnit) {
  if (unit === 'yard' || unit === 'panel') return null
  const yards = formatLength(toYards(quantity, unit), 'yard')
  const times = unit === 'meter' ? ' × 100' : ''
  return `${formatLength(quantity, unit)}${times} ÷ ${lengthFormat.format(centimetersInYard)} = ${yards}`
}

export type Share = { forPieces: number; pieces: number }

export const totalUse = (quantity: number, { forPieces, pieces }: Share) =>
  Number(((quantity / forPieces) * pieces).toFixed(6))

export function describeUse(quantity: number, unit: LengthUnit, share?: Share) {
  const total = share ? totalUse(quantity, share) : quantity
  const inYards = unit === 'meter' || unit === 'centimeter'
  const shown = Number(total.toFixed(2))
  const steps = [
    share
      ? messages.fabricLength.share
          .replace('{used}', formatLength(quantity, unit))
          .replace('{for}', lengthFormat.format(share.forPieces))
          .replace('{pieces}', lengthFormat.format(share.pieces))
      : formatLength(quantity, unit),
    ...(share ? [formatLength(shown, unit)] : []),
    ...(inYards ? [formatLength(toYards(total, unit, 2), 'yard')] : []),
  ]
  return steps.length > 1 ? steps.join(' = ') : null
}
