import { today } from '@/shared/format'
import type { TypedGoods } from '@/shared/sale-goods/typed-goods'
import type { Order, OrderedModel } from './order-requests'
import type { OrderInput } from './order-rules'

export const emptyOrder = (): OrderInput => ({
  kind: 'regional',
  reseller_id: '',
  customer_id: '',
  customer_name: '',
  phone: '',
  address: '',
  location_id: '',
  ordered_on: today(),
  goods: '{}',
  discount: '',
  shipping_fee: '',
  note: '',
  payment: 'unpaid',
  paid_into: '',
})

function toTyped({ sets, singles }: OrderedModel) {
  return {
    sets: Object.fromEntries(
      sets.map(({ size_id, set_count }) => [size_id, String(set_count)]),
    ),
    leftOut: sets.flatMap(({ left_out }) => left_out.map(({ id }) => id)),
    pieces: Object.fromEntries(singles.map(({ id, quantity }) => [id, String(quantity)])),
    prices: Object.fromEntries(
      [...singles, ...sets].map(({ size_id, price }) => [size_id, String(price)]),
    ),
  }
}

export function toOrderInput(order: Order, customerId: string | null): OrderInput {
  const goods: TypedGoods = Object.fromEntries(
    order.models.map((model) => [model.id, toTyped(model)]),
  )
  const isOnline = order.kind === 'online'
  return {
    ...emptyOrder(),
    kind: order.kind,
    reseller_id: order.reseller_id ?? '',
    customer_id: isOnline ? (customerId ?? '') : '',
    customer_name: isOnline ? order.customer_name : '',
    phone: isOnline ? (order.phone ?? '') : '',
    address: isOnline ? (order.address ?? '') : '',
    location_id: order.location_id,
    ordered_on: order.ordered_on,
    goods: JSON.stringify(goods),
    discount: order.discount ? String(order.discount) : '',
    shipping_fee: order.shipping_fee ? String(order.shipping_fee) : '',
    note: order.note ?? '',
  }
}
