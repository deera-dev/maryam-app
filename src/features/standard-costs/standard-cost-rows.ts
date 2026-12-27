import { plainText } from '@/shared/entry-table/directory'
import type { EntryColumn } from '@/shared/entry-table/entry-column'
import {
  addProblem,
  type EntryRow,
  isBlankRow,
  type RowProblems,
  readRows,
  writeRows,
} from '@/shared/entry-table/entry-rows'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { StandardCost } from './standard-cost-requests'

const texts = messages.standardCost
const mostPrice = 100_000_000
const quantityPattern = /^\d{1,7}([.,]\d{1,4})?$/

const readQuantity = (text = '') =>
  quantityPattern.test(text.trim()) ? Number(text.trim().replace(',', '.')) : Number.NaN

function multiply({ quantity, price }: EntryRow) {
  const total = Math.round(readQuantity(quantity) * Number(price))
  return total > 0 ? texts.sum.replace('{amount}', formatNumber(total)) : undefined
}

export const standardCostColumns: EntryColumn[] = [
  {
    id: 'name',
    label: texts.name,
    headings: ['Nama', 'Alat', 'Barang', 'Aksesoris'],
    kind: 'text',
    mostLetters: 60,
  },
  {
    id: 'price',
    label: texts.price,
    headings: ['Harga', 'Harga satuan'],
    kind: 'money',
  },
  {
    id: 'quantity',
    label: texts.quantity,
    headings: ['Jumlah', 'Per baju', 'Jumlah per baju'],
    kind: 'quantity',
    unit: multiply,
  },
]

export function readStandardCosts(content: string) {
  const problems: RowProblems = {}
  const lines: StandardCost[] = []
  const taken = new Set<string>()
  let skipped = 0

  readRows(content).forEach((row, place) => {
    if (isBlankRow(row)) return
    if (!row.price?.trim()) {
      skipped += 1
      return
    }
    const report = (column: string, text: string, isMissing = false) =>
      addProblem(problems, place, column, { text, isMissing })
    const name = (row.name ?? '').trim()
    const price = Number(row.price)
    const typed = (row.quantity ?? '').trim()
    const quantity = typed ? readQuantity(typed) : 0

    if (!name) report('name', texts.checkName, true)
    else if (taken.has(plainText(name))) report('name', texts.twice)
    taken.add(plainText(name))
    if (!(price >= 1 && price <= mostPrice)) report('price', texts.checkPrice)
    if (Number.isNaN(quantity)) report('quantity', texts.checkQuantity)
    if (!problems[place]) lines.push({ name, quantity, unit_price: price })
  })
  return { problems, lines, skipped }
}

export function writeStandardCosts(lines: StandardCost[]) {
  return writeRows(
    lines.map(({ name, quantity, unit_price }) => ({
      name,
      price: String(unit_price),
      quantity: quantity === 0 ? '' : String(quantity).replace('.', ','),
    })),
  )
}

export const usualNames = writeRows(
  texts.usual.map(({ name, quantity }) => ({ name, price: '', quantity })),
)
