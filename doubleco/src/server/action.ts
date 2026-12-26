import { z } from 'zod'
import { Rejection } from './rejection'

export type Action = (input: unknown) => Promise<unknown>
export type Actions = Record<string, Action>

export function defineAction<Schema extends z.ZodType>(
  schema: Schema,
  handle: (input: z.output<Schema>) => Promise<unknown>,
): Action {
  return (input) => {
    const parsed = schema.safeParse(input)
    if (!parsed.success) throw new Rejection('INVALID_INPUT', parsed.error.issues)
    return handle(parsed.data)
  }
}

export const nothing = z.object({})
export const uuid = z.uuid()
export const day = z.iso.date()
export const category = z.enum(['S', 'M', 'L'])
export const reason = z
  .string()
  .trim()
  .max(200)
  .nullish()
  .transform((value) => value || 'Diubah lewat tampilan Doubleco')
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null)
