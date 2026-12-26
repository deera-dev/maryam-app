import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'

const texts = messages.workOrder
const idList = z.array(z.string())
const { tooLong } = messages.check

export function readIds(content: string) {
  try {
    return idList.parse(JSON.parse(content))
  } catch {
    return []
  }
}

export const workOrderRules = z
  .object({
    cutter_id: requiredChoice,
    ordered_on: z.string().min(1, texts.checkDate),
    main_fabric_id: requiredChoice,
    combination_fabric_ids: z.string().transform(readIds),
    size_ids: z
      .string()
      .transform(readIds)
      .refine((ids) => ids.length > 0, texts.checkSizes),
    pattern_code: z.string().trim().toUpperCase().max(40, tooLong),
    sample: z.string().pipe(z.enum(['same', 'changed'])),
    change_note: z.string().trim().max(1000, tooLong),
    note: z.string().trim().max(1000, tooLong),
    photo_path: z.string(),
    short_code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^$|^[A-Z]{3}$/, messages.fabric.checkShortCode),
  })
  .refine(({ sample, change_note }) => sample === 'same' || change_note !== '', {
    path: ['change_note'],
    message: texts.checkChange,
  })

export type WorkOrderInput = z.input<typeof workOrderRules>
export type WorkOrderOutput = z.output<typeof workOrderRules>
