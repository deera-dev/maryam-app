import { z } from 'zod'
import { mostSpreads } from '@/shared/cutting-rates'
import { requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { RecordedCut } from './cutting-requests'
import { countCut, isShared, isShareKnown } from './fabric-share'
import { hasWholePanels, isCounted, toUsages } from './fabric-usages'
import { readUsedFabrics, readWhole } from './used-fabrics'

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

export function countedPieces(content: string) {
  return filledPieces(content).reduce((sum, { quantity }) => sum + (quantity || 0), 0)
}

const highestRate = 10_000_000

const cutFields = z.object({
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
    .refine(
      ({ fabrics }) =>
        hasWholePanels(toUsages(fabrics.filter((fabric) => !isShared(fabric)))),
      messages.receiveFabric.wholePanels,
    )
    .refine(
      ({ fabrics }) =>
        fabrics.filter(isShared).every(({ for_pieces }) => readWhole(for_pieces) > 0),
      messages.fabricLength.checkForPieces,
    ),
  main_fabric_id: z.string(),
  short_code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^$|^[A-Z]{3}$/, messages.fabric.checkShortCode),
  results: z
    .string()
    .transform((content) =>
      filledPieces(content).filter(({ quantity }) => quantity !== 0),
    )
    .refine((pieces) => pieces.length > 0, texts.checkResults)
    .refine((pieces) => pieces.every(({ quantity }) => quantity > 0), texts.checkPieces),
  spreads: z
    .string()
    .trim()
    .refine(
      (typed) =>
        typed === '' || (wholeNumber.test(typed) && +typed >= 1 && +typed <= mostSpreads),
      messages.cuttingWage.checkSpreads,
    )
    .transform((typed) => (typed ? Number(typed) : null)),
  own_rate: z
    .string()
    .refine((typed) => Number(typed) <= highestRate, messages.wageRate.checkAmount)
    .transform((typed) => Number(typed) || null),
  note: z.string().trim().max(500, messages.check.tooLong),
  reason: z.string().trim().max(500, messages.check.tooLong),
})

const correctedFields = cutFields.extend({
  reason: cutFields.shape.reason.min(1, messages.void.checkReason),
})
const piecesOnlyRules = correctedFields.extend({
  fabrics: z.string().transform(() => ({ fabrics: [], usages: [] })),
})

function countFabrics(isUncolored: boolean) {
  return (typed: z.output<typeof cutFields>, context: z.RefinementCtx) => {
    const { fabrics } = typed.fabrics
    const { main_fabric_id, results } = typed
    const cut = countCut({ fabrics, mainFabricId: main_fabric_id, results, isUncolored })
    const usages = toUsages(fabrics, { cut })
    const report = (message: string) =>
      context.addIssue({ code: 'custom', path: ['fabrics'], message })
    if (!isShareKnown(fabrics, cut)) report(messages.fabricLength.missingPieces)
    else if (!hasWholePanels(usages)) report(messages.receiveFabric.wholePanels)
    return {
      ...typed,
      main_fabric_id: cut.mainFabricId,
      fabrics: { fabrics, usages },
    }
  }
}

export const cuttingRules = cutFields.transform(countFabrics(false))

export function rulesFor({ usages, is_uncolored }: RecordedCut) {
  return usages.length > 0
    ? correctedFields.transform(countFabrics(is_uncolored))
    : piecesOnlyRules
}

export type CuttingInput = z.input<typeof cuttingRules>
export type CuttingOutput = z.output<typeof cuttingRules>
