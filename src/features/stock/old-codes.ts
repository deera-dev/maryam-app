import { z } from 'zod'
import { plainText } from '@/shared/entry-table/directory'
import { readKept } from '@/shared/entry-table/kept-json'
import type { NewRecords } from '@/shared/entry-table/new-records'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { describeUnknownCode, isInTwoYears } from '@/shared/product-models/model-choices'
import type { OpeningDirectory } from './opening-sheet'

const texts = messages.pastModel

const oldCodeRules = z.object({ id: z.string(), code: z.string(), cut_on: z.string() })
const newColorRules = z.object({ id: z.string(), name: z.string() })

export type OldCode = z.infer<typeof oldCodeRules>
export type OldCodes = NewRecords<OldCode>
export type NewColors = NewRecords<z.infer<typeof newColorRules>>

export const readOldCodes = (content: string) =>
  readKept<OldCodes>(z.record(z.string(), oldCodeRules), content, {})
export const readNewColors = (content: string) =>
  readKept<NewColors>(z.record(z.string(), newColorRules), content, {})

export const createOldCode = (code: string, latest: OldCode | undefined): OldCode => ({
  id: crypto.randomUUID(),
  code,
  cut_on: latest?.cut_on ?? '',
})
export const createNewColor = (name: string): NewColors[string] => ({
  id: crypto.randomUUID(),
  name,
})

export const checkCutDate = (day: string) =>
  day !== '' && day <= today() ? undefined : messages.cutting.checkDate

type ReadCode = {
  code: string
  parts: { cutter_id: string; sequence_number: number; main_fabric_id: string }
}

export function parseCode(typed: string, directory: OpeningDirectory) {
  const [, initials = '', digits = '', shortCode = ''] =
    /^([A-Z]{1,2})[-. ]?0*([1-9]\d{0,4})[-. ]?([A-Z]{3})$/.exec(
      typed.trim().toUpperCase(),
    ) ?? []
  if (!initials) return undefined
  const cutter = directory.cutters.find((known) => known.initials === initials)
  const fabric = directory.fabrics.find((known) => known.short_code === shortCode)
  return {
    code: [initials, digits.padStart(3, '0'), shortCode].join('-'),
    parts:
      cutter && fabric
        ? {
            cutter_id: cutter.id,
            sequence_number: Number(digits),
            main_fabric_id: fabric.id,
          }
        : undefined,
    problem: cutter
      ? texts.noFabric.replace('{shortCode}', shortCode)
      : texts.noCutter.replace('{initials}', initials),
  }
}

export function findCode(typed: string, directory: OpeningDirectory) {
  const parsed = parseCode(typed, directory)
  const { models } = directory
  const model = models.find(typed) ?? (parsed && models.find(parsed.code))
  const isAmbiguous = isInTwoYears(models.choices, parsed?.code ?? typed)
  const old: ReadCode | undefined =
    !model && !isAmbiguous && parsed?.parts
      ? { code: parsed.code, parts: parsed.parts }
      : undefined
  return {
    model,
    old,
    oldKey: plainText(parsed?.code ?? typed),
    problem:
      !isAmbiguous && parsed && !parsed.parts
        ? parsed.problem
        : describeUnknownCode(models.choices, parsed?.code ?? typed),
  }
}
