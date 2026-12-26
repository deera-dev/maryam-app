import { z } from 'zod'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.openingMaterial

export const countedOn = z
  .string()
  .refine((day) => day !== '' && day <= today(), texts.checkDay)
export const openingNote = z.string().trim().max(500, messages.check.tooLong)

export const emptyOpening = () => ({ counted_on: today(), note: '' })

export const openingLabels = {
  counted_on: texts.day,
  note: messages.purchase.noteShort,
}
