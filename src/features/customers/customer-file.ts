import { activeOrArchived, fileRows, keepDigits } from '@/shared/list/list-file'
import { messages } from '@/shared/messages'
import type { CustomerRow } from './customer-requests'

const texts = messages.customer

export const customerFileRows = (customers: CustomerRow[]) =>
  fileRows(
    [
      [texts.name, ({ name }) => name],
      [texts.phone, ({ phone }) => keepDigits(phone)],
      [texts.address, ({ address }) => address],
      [
        texts.channel,
        ({ channels }) => channels.map((channel) => texts.channels[channel]).join(', '),
      ],
      [messages.reseller.region, ({ regions }) => regions.join(', ')],
      [messages.settings.statusLabel, activeOrArchived],
      [texts.purchases, ({ purchases }) => purchases],
      [texts.lastBought, ({ last_bought_on }) => last_bought_on],
      [texts.totalInTable, ({ total }) => total],
      [messages.order.unpaidInTable, ({ unpaid }) => unpaid],
    ],
    customers,
  )
