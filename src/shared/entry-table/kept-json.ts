import type { z } from 'zod'

export function readKept<Kept>(rules: z.ZodType<Kept>, content: string, empty: Kept) {
  try {
    return rules.parse(JSON.parse(content))
  } catch {
    return empty
  }
}
