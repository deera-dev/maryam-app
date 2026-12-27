import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import { messages } from '@/shared/messages'

const prefix = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{2,5}$/, messages.brandSettings.checkPrefix)

const laterPrefix = prefix.or(z.literal(''))

export const prefixFields = {
  delivery_note: 'delivery_note_prefix',
  receipt: 'receipt_prefix',
  payment_slip: 'payment_slip_prefix',
  purchase: 'purchase_prefix',
  stock_count: 'stock_count_prefix',
  finishing_batch: 'finishing_batch_prefix',
  sewing_card: 'sewing_card_prefix',
  sales_order: 'sales_order_prefix',
  sales_return: 'sales_return_prefix',
  order_return: 'order_return_prefix',
  cash_closing: 'cash_closing_prefix',
  cash_advance: 'cash_advance_prefix',
  cash_entry: 'cash_entry_prefix',
  payable_payment: 'payable_payment_prefix',
  opening_material: 'opening_material_prefix',
  opening_payable: 'opening_payable_prefix',
} as const satisfies Record<Database['public']['Enums']['document_type'], string>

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
    sewing_card_prefix: laterPrefix,
    sales_order_prefix: laterPrefix,
    sales_return_prefix: laterPrefix,
    order_return_prefix: laterPrefix,
    cash_closing_prefix: laterPrefix,
    cash_advance_prefix: laterPrefix,
    cash_entry_prefix: laterPrefix,
    payable_payment_prefix: laterPrefix,
    opening_material_prefix: laterPrefix,
    opening_payable_prefix: laterPrefix,
  })
  .superRefine((values, context) => {
    const fields = Object.values(prefixFields)
    for (const [index, field] of fields.entries()) {
      if (
        values[field] &&
        fields.slice(0, index).some((earlier) => values[earlier] === values[field])
      ) {
        context.addIssue({
          code: 'custom',
          path: [field],
          message: messages.brandSettings.checkSamePrefix,
        })
      }
    }
  })

export type BrandSettings = z.input<typeof settingsRules>
