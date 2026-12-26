import { z } from 'zod'
import { optionalPhone, requiredChoice } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import {
  linesWorth,
  readSoldLines,
  soldLinesField,
  toLineArgs,
} from '@/shared/selling/sold-lines'

const texts = messages.sale

export const paymentMethods = ['cash', 'transfer', 'qris'] as const
export const discountKinds = ['amount', 'percent'] as const

type Typed = Record<'lines' | 'discount_kind' | 'discount' | 'cash_received', string>

export function addUpSale({ lines, discount_kind, discount, cash_received }: Typed) {
  const subtotal = linesWorth(readSoldLines(lines))
  const typed = Number(discount)
  const off = discount_kind === 'percent' ? Math.round((subtotal * typed) / 100) : typed
  const total = subtotal - off
  return {
    subtotal,
    discount: off,
    total,
    change: cash_received === '' ? 0 : Number(cash_received) - total,
  }
}

export const isPhoneNumber = (typed: string) =>
  typed.trim() !== '' && optionalPhone.safeParse(typed).success

export const saleRules = z
  .object({
    location_id: requiredChoice,
    lines: soldLinesField,
    customer_id: z.string(),
    customer_name: z.string().trim().max(100, messages.check.tooLong),
    customer_phone: optionalPhone,
    discount_kind: z.string().pipe(z.enum(discountKinds)),
    discount: z.string(),
    payment_method: z.string().pipe(z.enum(paymentMethods)),
    cash_received: z.string(),
  })
  .transform((sale, context) => {
    const { discount, total, change } = addUpSale({
      ...sale,
      lines: JSON.stringify(sale.lines),
    })
    const isCash = sale.payment_method === 'cash'
    if (total <= 0) {
      context.addIssue({
        code: 'custom',
        path: ['discount'],
        message: texts.checkDiscount,
      })
    } else if (isCash && change < 0) {
      context.addIssue({
        code: 'custom',
        path: ['cash_received'],
        message: texts.checkCash,
      })
    }
    return {
      location_id: sale.location_id,
      lines: toLineArgs(sale.lines),
      ...readBuyer(sale),
      payment_method: sale.payment_method,
      discount,
      ...(isCash && sale.cash_received !== ''
        ? { cash_received: Number(sale.cash_received) }
        : {}),
    }
  })

type TypedBuyer = Record<'customer_id' | 'customer_name' | 'customer_phone', string>

function readBuyer({ customer_id, customer_name, customer_phone }: TypedBuyer) {
  if (customer_id !== '') return { customer_id, customer_name }
  if (customer_phone === '' && isPhoneNumber(customer_name)) {
    return { customer_name: '', customer_phone: customer_name }
  }
  return { customer_name, ...(customer_phone === '' ? {} : { customer_phone }) }
}

export type SaleInput = z.input<typeof saleRules>
export type SaleOutput = z.output<typeof saleRules>

export type PaidSale = { id: string; storeId: string; total: number; change: number }

export function addUpPaid({ location_id, lines, discount, cash_received }: SaleOutput) {
  const worth = lines
    .flatMap(({ price, items }) => items.map(({ quantity }) => price * quantity))
    .reduce((sum, amount) => sum + amount, 0)
  const total = worth - discount
  const change = cash_received === undefined ? 0 : cash_received - total
  return { storeId: location_id, total, change }
}

const notes = [50_000, 100_000]

export function likelyCash(total: number) {
  if (total <= 0) return []
  const rounded = notes.map((note) => Math.ceil(total / note) * note)
  return [...new Set([total, ...rounded])]
}
