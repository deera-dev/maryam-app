import { messages } from '@/shared/messages'
import { pairLines } from './receipt-lines'
import {
  type WriteReceipt,
  writeDiscount,
  writeGoods,
  writeReceipt,
  writeTotal,
} from './receipt-parts'

const texts = messages.receipt.sample

const goods = { period_label: '', size_name: 'L', quantity: 3, price: 150_000 }
const amount = goods.quantity * goods.price
const discount = 50_000

export const writeSampleReceipt: WriteReceipt = (brand, columns) =>
  writeReceipt(
    {
      document_number: texts.number,
      location_name: texts.store,
      location_address: texts.address,
      created_at: new Date().toISOString(),
      created_by_name: texts.seller,
      customer_name: texts.customer,
    },
    {
      brand,
      columns,
      title: texts.title,
      isVoided: false,
      goods: writeGoods({ ...goods, code: texts.code, amount }, texts.colors, columns),
      payment: [
        ...writeDiscount(amount, discount, columns),
        ...writeTotal(messages.sale.total, amount - discount, columns),
        ...pairLines(messages.sale.methods.cash, '400.000', columns),
      ],
    },
  )
