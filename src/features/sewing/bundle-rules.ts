import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { CutSize, WageLevel } from './model-requests'

const texts = messages.issueCards
const typedBundles = z.object({
  oneColor: z.boolean(),
  perCard: z.string().default(''),
  typed: z.record(z.string(), z.string()),
})

type SizeLeft = Pick<CutSize, 'id' | 'name' | 'remaining'> &
  Partial<Pick<CutSize, 'colors'>>
export type TypedBundles = z.infer<typeof typedBundles>
export type Bundle = {
  size_id: string
  fabric_colorway_id: string | null
  quantity: number
}

export const mostCardsOfModel = 200
export const noBundles = JSON.stringify({ oneColor: false, perCard: '', typed: {} })

export function readBundles(content: string): TypedBundles {
  try {
    return typedBundles.parse(JSON.parse(content))
  } catch {
    return { oneColor: false, perCard: '', typed: {} }
  }
}

export function countBundles(typed: string) {
  return typed
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map(Number)
    .filter((quantity) => quantity > 0)
}

export function bundleRows({ sizes }: { sizes: SizeLeft[] }, oneColor: boolean) {
  return sizes.flatMap((size) =>
    oneColor
      ? (size.colors ?? []).map((color) => ({
          key: `${size.id}:${color.id}`,
          label: `${size.name} · ${color.name}`,
          remaining: color.remaining,
        }))
      : [{ key: size.id, label: size.name, remaining: size.remaining }],
  )
}

export function splitEvenly(
  model: { sizes: SizeLeft[] },
  { oneColor, perCard }: Pick<TypedBundles, 'oneColor' | 'perCard'>,
) {
  const [each = 0] = countBundles(perCard)
  if (each === 0) return {}
  return Object.fromEntries(
    bundleRows(model, oneColor)
      .filter(({ remaining }) => remaining > 0)
      .map(({ key, remaining }) => {
        const full = Array.from({ length: Math.floor(remaining / each) }, () => each)
        const rest = remaining % each
        return [key, (rest > 0 ? [...full, rest] : full).join(' ')]
      }),
  )
}

export function toBundles(content: string): Bundle[] {
  return Object.entries(readBundles(content).typed).flatMap(([key, typed]) => {
    const [size_id = '', fabric_colorway_id = null] = key.split(':')
    return countBundles(typed).map((quantity) => ({
      size_id,
      fabric_colorway_id,
      quantity,
    }))
  })
}

export const issueRules = z.object({
  taken_on: z.string().refine((day) => day !== '' && day <= today(), texts.checkDay),
  wage_level: requiredChoice.transform((level) => level as WageLevel),
  bundles: z
    .string()
    .transform(toBundles)
    .refine((bundles) => bundles.length > 0, texts.checkBundles)
    .refine((bundles) => bundles.length <= mostCardsOfModel, texts.tooMany),
})

export type IssueInput = z.input<typeof issueRules>
