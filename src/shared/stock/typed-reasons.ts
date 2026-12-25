import { z } from 'zod'

const typedReasons = z.record(
  z.string(),
  z.object({ reason: z.string(), note: z.string() }),
)
export type TypedReasons = z.infer<typeof typedReasons>

export function readReasons(content: string): TypedReasons {
  try {
    return typedReasons.parse(JSON.parse(content))
  } catch {
    return {}
  }
}

export function emptyReasons(ids: string[]) {
  return JSON.stringify(
    Object.fromEntries(ids.map((id) => [id, { reason: '', note: '' }])),
  )
}
