import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { RecordedCut } from './cutting-requests'
import { hasWholePanels, isCounted, readUsedFabrics, toUsages } from './used-fabrics'

const texts = messages.cutting
const typedPieces = z.record(z.string(), z.record(z.string(), z.string()))
const wholeNumber = /^\d{1,6}$/

export function readPieces(content: string): z.infer<typeof typedPieces> {
  try {
    return typedPieces.parse(JSON.parse(content))
  } catch {
    return {}
  }
}

export function filledPieces(content: string) {
  return Object.entries(readPieces(content)).flatMap(([colorway_id, sizes]) =>
    Object.entries(sizes)
      .filter(([, typed]) => typed.trim() !== '')
      .map(([size_id, typed]) => ({
        colorway_id,
        size_id,
        quantity: wholeNumber.test(typed.trim()) ? Number(typed) : Number.NaN,
      })),
  )
}

export const cuttingRules = z.object({
  cutter_id: requiredChoice,
  cut_on: z.string().refine((day) => day !== '' && day <= today(), texts.checkDate),
  fabrics: z
    .string()
    .transform((content) => {
      const fabrics = readUsedFabrics(content)
      return { fabrics, usages: toUsages(fabrics) }
    })
    .refine(({ usages }) => usages.length > 0, texts.checkFabrics)
    .refine(({ usages }) => isCounted(usages), messages.purchase.checkQuantity)
    .refine(({ usages }) => hasWholePanels(usages), messages.receiveFabric.wholePanels),
  main_fabric_id: z.string(),
  short_code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^$|^[A-Z]{3}$/, messages.fabric.checkShortCode),
  results: z
    .string()
    .transform(filledPieces)
    .refine((pieces) => pieces.length > 0, texts.checkResults)
    .refine((pieces) => pieces.every(({ quantity }) => quantity > 0), texts.checkPieces),
  note: z.string().trim().max(500, messages.check.tooLong),
  reason: z.string().trim().max(500, messages.check.tooLong),
})

const correctedRules = cuttingRules.extend({
  reason: cuttingRules.shape.reason.min(1, messages.void.checkReason),
})
const piecesOnlyRules = correctedRules.extend({
  fabrics: z.string().transform(() => ({ fabrics: [], usages: [] })),
})

export function rulesFor({ usages }: RecordedCut) {
  return usages.length > 0 ? correctedRules : piecesOnlyRules
}

export type CuttingInput = z.input<typeof cuttingRules>
export type CuttingOutput = z.output<typeof cuttingRules>
