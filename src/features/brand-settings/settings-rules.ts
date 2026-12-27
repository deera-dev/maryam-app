import { z } from 'zod'
import { messages } from '@/shared/messages'

const prefix = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2,5}$/, messages.brandSettings.checkPrefix)

export const prefixFields = {
  delivery_note: 'delivery_note_prefix',
  receipt: 'receipt_prefix',
  payment_slip: 'payment_slip_prefix',
  purchase: 'purchase_prefix',
  stock_count: 'stock_count_prefix',
  finishing_batch: 'finishing_batch_prefix',
} as const

export const settingsRules = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, messages.check.required)
      .max(100, messages.check.tooLong),
    primary_color: z.string(),
    address: z.string().trim(),
    whatsapp_number: z
      .string()
      .refine(
        (value) => !value.trim() || /^\d{9,14}$/.test(value.replace(/[\s+().-]/g, '')),
        messages.brandSettings.checkWhatsapp,
      ),
    document_footer: z.string().trim(),
    session_timeout_minutes: z.string(),
    sewing_day_limit: z
      .string()
      .trim()
      .refine(
        (days) => days === '' || (/^\d{1,3}$/.test(days) && +days >= 1 && +days <= 365),
        messages.brandSettings.checkSewingDays,
      ),
    delivery_note_prefix: prefix,
    receipt_prefix: prefix,
    payment_slip_prefix: prefix,
    purchase_prefix: prefix,
    stock_count_prefix: prefix,
    finishing_batch_prefix: prefix,
  })
  .superRefine((values, context) => {
    const fields = Object.values(prefixFields)
    for (const [index, field] of fields.entries()) {
      if (fields.slice(0, index).some((earlier) => values[earlier] === values[field])) {
        context.addIssue({
          code: 'custom',
          path: [field],
          message: messages.brandSettings.checkSamePrefix,
        })
      }
    }
  })

export type BrandSettings = z.input<typeof settingsRules>
