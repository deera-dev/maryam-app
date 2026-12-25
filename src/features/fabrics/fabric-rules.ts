import { z } from 'zod'
import { requiredChoice, requiredText } from '@/shared/form-rules'
import { messages } from '@/shared/messages'

const colorwayRules = z.array(
  z.object({
    id: z.string(),
    code: z.string(),
    color_id: z.string(),
    archived: z.boolean(),
    saved: z.boolean(),
  }),
)

export type ColorwayRow = z.infer<typeof colorwayRules>[number]

export function readColorways(content: string): ColorwayRow[] {
  try {
    return colorwayRules.parse(JSON.parse(content))
  } catch {
    return []
  }
}

export function newColorway(): ColorwayRow {
  const id = crypto.randomUUID()
  return { id, code: '', color_id: '', archived: false, saved: false }
}

export const fabricRules = z.object({
  name: requiredText(100),
  supplier_id: requiredChoice,
  vendor_code: z.string().trim().max(50, messages.check.tooLong),
  fabric_type_id: requiredChoice,
  short_code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, messages.fabric.checkShortCode),
  unit: z.string().pipe(z.enum(['yard', 'panel'])),
  colorways: z
    .string()
    .transform(readColorways)
    .refine(
      (rows) =>
        rows.some(({ archived }) => !archived) &&
        rows.every(({ color_id }) => color_id !== ''),
      messages.fabric.checkColors,
    ),
})

export type FabricInput = z.input<typeof fabricRules>
export type FabricOutput = z.output<typeof fabricRules>
