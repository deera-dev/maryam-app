import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { pairLines, type ReceiptLine } from '@/shared/print/receipt/receipt-lines'
import {
  type WriteReceipt,
  writeDiscount,
  writeGoods,
  writeReceipt,
  writeTotal,
} from '@/shared/print/receipt/receipt-parts'
import type { SalesReturn } from './return-requests'
import type { Sale, SaleLine } from './sale-requests'

const texts = messages.receipt

const nameWithAmount = (item: { plain_color_name: string; quantity: number }) =>
  `${item.plain_color_name} ${formatNumber(item.quantity)}`

function describeSold({ unit, set_count, items }: SaleLine) {
  if (unit === 'single_piece') return items.map(nameWithAmount).join(', ')
  const sets = messages.selling.sets.replace('{amount}', formatNumber(set_count ?? 0))
  return `${sets}: ${items.map(({ plain_color_name }) => plain_color_name).join(', ')}`
}

function writePayment(sale: Sale, columns: number): ReceiptLine[] {
  const change = sale.change ?? 0
  const paid =
    sale.payment_method === 'cash' ? (sale.cash_received ?? sale.total) : sale.total
  return [
    ...writeDiscount(sale.subtotal, sale.discount, columns),
    ...writeTotal(messages.sale.total, sale.total, columns),
    ...pairLines(messages.sale.methods[sale.payment_method], formatNumber(paid), columns),
    ...(change > 0 ? pairLines(messages.sale.change, formatNumber(change), columns) : []),
  ]
}

export const writeSaleReceipt =
  (sale: Sale): WriteReceipt =>
  (brand, columns) =>
    writeReceipt(sale, {
      brand,
      columns,
      isVoided: sale.status === 'voided',
      goods: sale.lines.flatMap((line) => writeGoods(line, describeSold(line), columns)),
      payment: writePayment(sale, columns),
    })

export const writeReturnReceipt =
  (returned: SalesReturn): WriteReceipt =>
  (brand, columns) => {
    const worth = returned.lines.reduce((sum, { amount }) => sum + amount, 0)
    return writeReceipt(returned, {
      brand,
      columns,
      title: texts.returnTitle,
      about: [texts.fromSale.replace('{number}', returned.sale_number)],
      isVoided: returned.voided_at !== null,
      goods: returned.lines.flatMap((line) =>
        writeGoods(line, line.items.map(nameWithAmount).join(', '), columns),
      ),
      payment: [
        ...writeDiscount(worth, worth - returned.total, columns),
        ...writeTotal(messages.salesReturn.moneyBack, returned.total, columns),
        ...pairLines(
          texts.refundedBy,
          messages.sale.methods[returned.refund_method],
          columns,
        ),
      ],
    })
  }
