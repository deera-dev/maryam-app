import { formatDay, formatNumber, formatRupiah, formatTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import {
  centeredLines,
  pairLines,
  type ReceiptLine,
  ruleLine,
  startLines,
} from '@/shared/print/receipt/receipt-lines'
import { formatPieces } from '@/shared/stock/stock-lines'
import type { Sale, SaleLine } from './sale-requests'

const texts = messages.receipt

export type ReceiptBrand = {
  name: string
  whatsapp: string | null
  footer: string | null
}

function describeColors({ unit, items }: SaleLine) {
  return items
    .map(({ plain_color_name, quantity }) =>
      unit === 'color_set'
        ? plain_color_name
        : `${plain_color_name} ${formatNumber(quantity)}`,
    )
    .join(', ')
}

function writeGoods(line: SaleLine, columns: number): ReceiptLine[] {
  const { code, period_label, size_name, unit, set_count, quantity, price } = line
  const name = [code, period_label ? `(${period_label})` : '', size_name]
  const sets = messages.selling.sets.replace('{amount}', formatNumber(set_count ?? 0))
  const pieces = `${formatPieces(quantity)} x ${formatNumber(price)}`
  return [
    ...startLines(name.filter(Boolean).join(' '), columns).map((text) => ({
      ...text,
      isStrong: true,
    })),
    ...(unit === 'color_set'
      ? startLines(`${sets}: ${describeColors(line)}`, columns, 1)
      : startLines(describeColors(line), columns, 1)),
    ...pairLines(pieces, formatNumber(line.amount), columns),
  ]
}

function writePayment(sale: Sale, columns: number): ReceiptLine[] {
  const pair = (name: string, amount: number) =>
    pairLines(name, formatNumber(amount), columns)
  const change = sale.change ?? 0
  return [
    ...(sale.discount > 0
      ? [
          ...pair(messages.sale.beforeDiscountShort, sale.subtotal),
          ...pair(messages.sale.discount, -sale.discount),
        ]
      : []),
    ...pairLines(messages.sale.total, formatRupiah(sale.total), columns).map((line) => ({
      ...line,
      isStrong: true,
      isTall: true,
    })),
    ...pair(
      messages.sale.methods[sale.payment_method],
      sale.payment_method === 'cash' ? (sale.cash_received ?? sale.total) : sale.total,
    ),
    ...(change > 0 ? pair(messages.sale.change, change) : []),
  ]
}

export function writeSaleReceipt(sale: Sale, brand: ReceiptBrand, columns: number) {
  const rule = ruleLine(columns)
  const center = (text: string | null) => (text ? centeredLines(text, columns) : [])
  return [
    ...center(brand.name).map((line) => ({ ...line, isStrong: true })),
    ...center(sale.location_name),
    ...center(sale.location_address),
    ...center(brand.whatsapp ? texts.whatsapp.replace('{number}', brand.whatsapp) : null),
    rule,
    ...startLines(sale.document_number, columns),
    ...startLines(
      `${formatDay(sale.created_at)} ${formatTime(sale.created_at)}`,
      columns,
    ),
    ...(sale.created_by_name
      ? startLines(texts.seller.replace('{name}', sale.created_by_name), columns)
      : []),
    ...(sale.customer_name
      ? startLines(texts.customer.replace('{name}', sale.customer_name), columns)
      : []),
    ...(sale.status === 'voided'
      ? center(texts.voided).map((line) => ({ ...line, isStrong: true }))
      : []),
    rule,
    ...sale.lines.flatMap((line) => writeGoods(line, columns)),
    rule,
    ...writePayment(sale, columns),
    rule,
    ...center(brand.footer),
  ]
}
