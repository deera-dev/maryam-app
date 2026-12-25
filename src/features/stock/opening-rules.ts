import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { readNewColors, readOldCodes } from './old-codes'
import { readOpenings } from './opening-rows'
import type { OpeningDirectory } from './opening-sheet'

const texts = messages.entryTable

const openingFields = z.object({
  location_id: requiredChoice,
  rows: z.string().min(1, texts.empty),
  old_codes: z.string(),
  new_colors: z.string(),
  note: z.string().trim().max(500, messages.check.tooLong),
})

export type OpeningInput = z.input<typeof openingFields>

export function readTypedOpenings(typed: OpeningInput, directory: OpeningDirectory) {
  return readOpenings(typed.rows, {
    directory,
    oldCodes: readOldCodes(typed.old_codes),
    newColors: readNewColors(typed.new_colors),
    locationId: typed.location_id,
  })
}

export function openingRules(directory: OpeningDirectory) {
  return openingFields.transform((values, context) => {
    const read = readTypedOpenings(values, directory)
    const wrongRows = Object.keys(read.problems).length
    if (wrongRows > 0 || read.openings.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['rows'],
        message: wrongRows
          ? texts.check.replace('{amount}', String(wrongRows))
          : texts.empty,
      })
    }
    if (read.isUndated) {
      context.addIssue({
        code: 'custom',
        path: ['old_codes'],
        message: messages.openingStock.checkOld,
      })
    }
    const { location_id, note } = values
    const { openings, pastModels, newColors } = read
    return {
      location_id,
      note,
      openings,
      past_models: pastModels,
      new_colors: newColors,
    }
  })
}

export type OpeningOutput = z.output<ReturnType<typeof openingRules>>
