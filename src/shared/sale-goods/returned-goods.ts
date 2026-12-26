import { z } from 'zod'

export type ReturnableLine = {
  key: string | number
  name: string
  items: { id: string; color_name: string; quantity: number; returned: number }[]
}

const amountRules = z.record(z.string(), z.number())

export function readReturned(content: string): Record<string, number> {
  try {
    return amountRules.parse(JSON.parse(content))
  } catch {
    return {}
  }
}

export function returnedAmounts(content: string) {
  return Object.entries(readReturned(content)).filter(([, quantity]) => quantity > 0)
}

export function everythingLeft(lines: Pick<ReturnableLine, 'items'>[]) {
  return Object.fromEntries(
    lines.flatMap(({ items }) =>
      items.map(({ id, quantity, returned }) => [id, quantity - returned]),
    ),
  )
}
