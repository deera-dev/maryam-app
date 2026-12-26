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

const texts = messages.receipt

export type ReceiptBrand = {
  name: string
  whatsapp: string | null
  footer: string | null
}
export type WriteReceipt = (brand: ReceiptBrand, columns: number) => ReceiptLine[]

type ReceiptDocument = {
  document_number: string
  location_name: string
  location_address: string | null
  created_at: string
  created_by_name: string | null
  customer_name: string | null
}
type Goods = {
  code: string
  period_label: string
  size_name: string
  quantity: number
  price: number
  amount: number
}
type Parts = {
  brand: ReceiptBrand
  columns: number
  title?: string
  about?: string[]
  isVoided: boolean
  goods: ReceiptLine[]
  payment: ReceiptLine[]
}

const strong = (lines: ReceiptLine[]) =>
  lines.map((line) => ({ ...line, isStrong: true }))

export function writeGoods(goods: Goods, colors: string, columns: number) {
  const { code, period_label, size_name, quantity, price, amount } = goods
  const name = [code, period_label ? `(${period_label})` : '', size_name]
  const pieces = `${formatPieces(quantity)} x ${formatNumber(price)}`
  return [
    ...strong(startLines(name.filter(Boolean).join(' '), columns)),
    ...startLines(colors, columns, 1),
    ...pairLines(pieces, formatNumber(amount), columns),
  ]
}

export function writeTotal(label: string, total: number, columns: number) {
  return strong(pairLines(label, formatRupiah(total), columns)).map((line) => ({
    ...line,
    isTall: true,
  }))
}

export function writeDiscount(subtotal: number, discount: number, columns: number) {
  if (discount <= 0) return []
  const { beforeDiscountShort, discount: label } = messages.sale
  return [
    ...pairLines(beforeDiscountShort, formatNumber(subtotal), columns),
    ...pairLines(label, formatNumber(-discount), columns),
  ]
}

export function writeReceipt(document: ReceiptDocument, parts: Parts): ReceiptLine[] {
  const { brand, columns, title, about = [], isVoided, goods, payment } = parts
  const { created_at, created_by_name, customer_name } = document
  const rule = ruleLine(columns)
  const center = (text: string | null | undefined) =>
    text ? centeredLines(text, columns) : []
  const facts = [
    document.document_number,
    `${formatDay(created_at)} ${formatTime(created_at)}`,
    ...about,
    created_by_name && texts.seller.replace('{name}', created_by_name),
    customer_name && texts.customer.replace('{name}', customer_name),
  ]
  return [
    ...strong(center(brand.name)),
    ...center(document.location_name),
    ...center(document.location_address),
    ...center(brand.whatsapp && texts.whatsapp.replace('{number}', brand.whatsapp)),
    rule,
    ...strong(center(title)),
    ...facts.flatMap((fact) => (fact ? startLines(fact, columns) : [])),
    ...strong(center(isVoided ? texts.voided : null)),
    rule,
    ...goods,
    rule,
    ...payment,
    rule,
    ...center(brand.footer),
  ]
}
