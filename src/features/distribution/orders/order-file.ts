import { fileRows } from '@/shared/list/list-file'
import { messages } from '@/shared/messages'
import type { OrderRow } from './order-requests'

const texts = messages.order

export const orderFileRows = (orders: OrderRow[]) =>
  fileRows(
    [
      [texts.number, ({ document_number }) => document_number],
      [texts.date, ({ ordered_on }) => ordered_on],
      [texts.kind, ({ kind }) => texts.kinds[kind]],
      [texts.customer, ({ customer_name }) => customer_name],
      [messages.reseller.region, ({ region }) => region],
      [messages.settings.statusLabel, ({ status }) => texts.statuses[status]],
      [texts.payment, ({ payment_status }) => texts.payments[payment_status]],
      [texts.pieces, ({ quantity }) => quantity],
      [texts.totalInTable, ({ total_price }) => total_price],
      [texts.unpaidInTable, ({ unpaid }) => unpaid],
    ],
    orders,
  )
