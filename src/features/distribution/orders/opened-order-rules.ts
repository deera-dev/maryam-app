import { z } from 'zod'

const itemRules = z.object({
  id: z.string(),
  color_name: z.string(),
  size_id: z.string(),
  size_name: z.string(),
})
const modelRules = z.array(
  z.object({
    id: z.string(),
    code: z.string(),
    period_label: z.string().nullable(),
    period_name: z.string(),
    sent: z.number(),
    price: z.number(),
    sets: z.array(
      z.object({
        size_id: z.string(),
        size_name: z.string(),
        set_count: z.number(),
        pieces: z.number(),
        price: z.number(),
        left_out: z.array(z.object({ id: z.string(), name: z.string() })),
      }),
    ),
    singles: z.array(itemRules.extend({ quantity: z.number(), price: z.number() })),
    items: z.array(itemRules.extend({ sent: z.number(), in_stock: z.number() })),
  }),
)
const paymentRules = z.array(
  z.object({
    id: z.string(),
    amount: z.number(),
    paid_on: z.string(),
    cash_account_name: z.string().nullable(),
    credit_order_number: z.string().nullable(),
    created_by_name: z.string().nullable(),
    can_void: z.boolean(),
    own_void_until: z.string().nullable(),
  }),
)
const lineRules = z.array(
  z.object({
    id: z.string(),
    code: z.string(),
    period_label: z.string().nullable(),
    size_name: z.string(),
    unit: z.enum(['color_set', 'single_piece']),
    price: z.number(),
    items: z.array(
      z.object({
        id: z.string(),
        color_name: z.string(),
        quantity: z.number(),
        returned: z.number(),
      }),
    ),
  }),
)
const returnRules = z.array(
  z.object({
    id: z.string(),
    document_number: z.string(),
    total: z.number(),
    reason: z.string(),
    created_at: z.string(),
    pieces: z.number(),
  }),
)

export const orderRowRules = z.object({
  models: modelRules,
  payments: paymentRules,
  lines: lineRules,
  returns: returnRules,
  debt_limit: z.number().nullable(),
  debt_if_sent: z.number().nullable(),
})
