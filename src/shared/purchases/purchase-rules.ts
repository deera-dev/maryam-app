import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.purchase

export const quantityPattern = /^\d{1,7}([.,]\d{1,2})?$/

export function readQuantity(typed: string) {
  return quantityPattern.test(typed.trim())
    ? Number(typed.trim().replace(',', '.'))
    : Number.NaN
}

export const priceRule = z
  .string()
  .refine((price) => Number(price) > 0, texts.checkPrice)
  .transform(Number)

export const purchaseFields = {
  supplier_id: requiredChoice,
  purchased_on: z.string().refine((day) => day !== '' && day <= today(), texts.checkDate),
  payment: z.string().pipe(z.enum(['cash', 'credit'])),
  cash_account_id: z.string(),
  due_date: z.string(),
  note: z.string().trim().max(500, messages.check.tooLong),
}

type PaymentValues = {
  purchased_on: string
  payment: 'cash' | 'credit'
  cash_account_id: string
  due_date: string
}

export function checkPayment(values: PaymentValues, context: z.RefinementCtx) {
  if (values.payment === 'cash' && !values.cash_account_id) {
    context.addIssue({
      code: 'custom',
      path: ['cash_account_id'],
      message: messages.check.choose,
    })
  }
  if (values.payment === 'credit' && !(values.due_date >= values.purchased_on)) {
    context.addIssue({
      code: 'custom',
      path: ['due_date'],
      message: texts.checkDueDate,
    })
  }
}

export function paymentOf({ payment, cash_account_id, due_date }: PaymentValues) {
  return payment === 'cash' ? { payment, cash_account_id } : { payment, due_date }
}

export const purchaseLabels = {
  supplier_id: texts.supplier,
  purchased_on: texts.date,
  payment: texts.payment,
  cash_account_id: texts.cashAccount,
  due_date: texts.dueDate,
  note: texts.noteShort,
}

export const emptyPurchase = () => ({
  supplier_id: '',
  purchased_on: today(),
  payment: 'cash',
  cash_account_id: '',
  due_date: '',
  note: '',
})

export type PurchaseInput = ReturnType<typeof emptyPurchase>
