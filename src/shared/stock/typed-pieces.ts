import { z } from 'zod'

const typedPieces = z.record(z.string(), z.record(z.string(), z.string()))
const wholeNumber = /^\d{1,6}$/

export function countPieces(typed: string) {
  return wholeNumber.test(typed.trim()) ? Number(typed) : Number.NaN
}

export type TypedPieces = z.infer<typeof typedPieces>

export function readTypedPieces(content: string): TypedPieces {
  try {
    return typedPieces.parse(JSON.parse(content))
  } catch {
    return {}
  }
}

export function filledPieces(content: string) {
  return Object.entries(readTypedPieces(content)).flatMap(([group, sizes]) =>
    Object.entries(sizes)
      .filter(([, typed]) => typed.trim() !== '')
      .map(([size, typed]) => ({
        group,
        size,
        quantity: countPieces(typed),
      })),
  )
}

export const enteredPieces = (content: string) =>
  filledPieces(content).filter(({ quantity }) => quantity !== 0)

export function addPieces(content: string) {
  return filledPieces(content).reduce((sum, { quantity }) => sum + (quantity || 0), 0)
}
