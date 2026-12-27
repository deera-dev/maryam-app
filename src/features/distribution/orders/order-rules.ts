import { z } from 'zod'
import { optionalPhone, requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { amountsIn } from '@/shared/sale-goods/typed-goods'

const texts = messages.order

const money = z.string().transform((typed) => Number(typed) || 0)

export const orderRules = z
  .object({
    kind: z.string().pipe(z.enum(['regional', 'online'])),
    reseller_id: z.string(),
    customer_id: z.string(),
    customer_name: z.string().trim().max(100, messages.check.tooLong),
    phone: optionalPhone,
    address: z.string().trim().max(500, messages.check.tooLong),
    location_id: requiredChoice,
    ordered_on: z
      .string()
      .refine((day) => day !== '' && day <= today(), messages.error.dayToCome),
    goods: z
      .string()
      .refine(
        (goods) => amountsIn(goods).some((amount) => amount !== 0),
        messages.openingStock.checkPieces,
      )
      .refine(
        (goods) => amountsIn(goods).every((amount) => amount >= 0),
        messages.cutting.checkPieces,
      ),
    discount: money,
    shipping_fee: money,
    note: z.string().trim().max(500, messages.check.tooLong),
    payment: z.string().pipe(z.enum(['unpaid', 'paid'])),
    paid_into: z.string(),
  })
  .superRefine((order, context) => {
    const refuse = (field: keyof typeof order, message: string) =>
      context.addIssue({ code: 'custom', path: [field], message })
    if (order.kind === 'regional' && !order.reseller_id) {
      refuse('reseller_id', messages.check.choose)
    }
    if (order.kind === 'online' && !order.customer_name) {
      refuse('customer_name', messages.check.required)
    }
    if (order.payment === 'paid' && !order.paid_into) {
      refuse('paid_into', messages.check.choose)
    }
  })

export type OrderInput = z.input<typeof orderRules>
export type OrderOutput = z.output<typeof orderRules>

export const orderLabels: Record<keyof OrderInput, string> = {
  kind: texts.kind,
  reseller_id: messages.reseller.one,
  customer_id: messages.customer.one,
  customer_name: texts.customer,
  phone: texts.phone,
  address: texts.address,
  location_id: texts.from,
  ordered_on: texts.date,
  goods: texts.goods,
  discount: texts.discount,
  shipping_fee: texts.shippingFee,
  note: messages.purchase.noteShort,
  payment: texts.payment,
  paid_into: messages.purchase.cashAccount,
}

export function buyerOf(order: OrderOutput) {
  return order.kind === 'regional'
    ? { reseller_id: order.reseller_id }
    : {
        ...(order.customer_id ? { customer_id: order.customer_id } : {}),
        customer_name: order.customer_name,
        phone: order.phone,
        address: order.address,
      }
}

export type Buyer = {
  id: string
  name: string
  phone: string | null
  address: string | null
}

export const nobody: Buyer = { id: '', name: '', phone: null, address: null }

export const fillBuyer = ({ id, name, phone, address }: Buyer) => ({
  customer_id: id,
  customer_name: name,
  phone: phone ?? '',
  address: address ?? '',
})
