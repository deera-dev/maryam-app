import { type EntryRow, readRows, writeRows } from '@/shared/entry-table/entry-rows'
import { formatLength, type LengthUnit } from '@/shared/fabrics/fabric-length'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { CostItem, CostPart, ProductCosts, TypedItem } from '../cost-requests'

const texts = messages.costForm
const mostPrice = 100_000_000_000
const quantityPattern = /^\d{1,7}([.,]\d{1,4})?$/

const singleParts = ['cutting', 'sewing', 'finishing'] as const

export type CostRow = EntryRow & { part: CostPart }
export const isCloth = ({ part }: CostRow) => part === 'fabric'
export const isPlain = ({ part, unit }: CostRow) => part === 'fabric' && !unit
export const canShare = ({ part, standard }: CostRow) =>
  part === 'other' || (part === 'supply' && !standard)
export type RowField = 'name' | 'quantity' | 'price' | 'pieces'
type Problems = Record<number, Partial<Record<RowField, string>>>

const showQuantity = (quantity: number) => String(quantity).replace('.', ',')
const showPieces = (pieces: number) => (pieces === 1 ? '' : String(pieces))

export const nameKey = (part: string, name: string | null | undefined) =>
  `${part}|${(name ?? '').trim().toLowerCase()}`

export function readQuantity(typed = '') {
  const text = typed.trim()
  return quantityPattern.test(text) ? Number(text.replace(',', '.')) : Number.NaN
}

function writeItem(item: CostItem, main: ProductCosts['main_fabric']): CostRow {
  const { part, name, quantity, unit_price, for_pieces } = item
  const isMain = nameKey('', name) === nameKey('', main.name)
  const isUncounted = item.is_standard && quantity === 0
  return {
    part,
    name: name ?? '',
    quantity: isUncounted ? '' : showQuantity(quantity),
    price: String(unit_price),
    pieces: showPieces(for_pieces),
    unit: item.unit ?? '',
    known: '',
    main: part === 'fabric' && isMain ? 'yes' : '',
    standard: item.standard_quantity === null ? '' : showQuantity(item.standard_quantity),
  }
}

export function blankRow(part: CostPart, name = ''): CostRow {
  return {
    part,
    name,
    quantity: '',
    price: '',
    pieces: '',
    unit: part === 'fabric' ? 'yard' : '',
    known: '',
    main: '',
    standard: '',
  }
}

export function isRecorded(cost: ProductCosts, part: CostPart) {
  const { records, pieces, cutting_rate, finishing_tasks } = cost
  if (part === 'fabric') return records.fabric.some(({ is_lining }) => !is_lining)
  if (part === 'cutting') return cutting_rate !== null
  if (part === 'finishing') return finishing_tasks.length > 0
  if (part !== 'sewing') return false
  const carded = records.sewing.reduce((total, { quantity }) => total + quantity, 0)
  return pieces > 0 && carded >= pieces
}

export function writeCostRows(cost: ProductCosts) {
  const { items, pieces, main_fabric } = cost
  const kept = items.map((item) => writeItem(item, main_fabric))
  const holds = (part: CostPart) => kept.some((row) => row.part === part)
  const rows = [...kept]
  if (!kept.some(({ main }) => main) && !isRecorded(cost, 'fabric')) {
    rows.unshift({
      ...blankRow('fabric', main_fabric.name),
      main: 'yes',
      unit: main_fabric.unit,
      price: String(main_fabric.price ?? ''),
      known: String(main_fabric.price ?? ''),
      pieces: showPieces(pieces || 1),
    })
  }
  for (const part of singleParts) {
    if (!holds(part) && !isRecorded(cost, part)) rows.push(blankRow(part))
  }
  return writeRows(rows)
}

function renameOldPart(row: EntryRow): EntryRow[] {
  const { part } = row
  if (part !== 'lining' && part !== 'embroidery') return [row]
  if (!row.price) return []
  const quantity = row.quantity || '1'
  return part === 'lining'
    ? [{ ...row, quantity, part: 'fabric', name: row.name || texts.oldParts.lining }]
    : [{ ...row, quantity, part: 'supply', name: texts.oldParts.embroidery }]
}

export const readCostRows = (content: string) =>
  readRows(content).flatMap(renameOldPart) as CostRow[]

function readRow(row: CostRow, report: (field: RowField, text: string) => void) {
  const { part, price = '', standard = '' } = row
  const isMeasured = isCloth(row)
  const name = (row.name ?? '').trim()
  const isCounted = isMeasured || part === 'supply'
  const isStandard = standard !== ''
  const unit_price = Number(price)
  const typed = (row.quantity ?? '').trim()
  const isEmpty = isStandard
    ? typed === '' && readQuantity(standard) === 0
    : typed === '' &&
      (unit_price === 0 || price === row.known) &&
      (Boolean(row.main) || name === '')
  if (isEmpty) return null

  const isNamed = isCounted || part === 'other'
  if (isNamed && !name) report('name', texts.checkName)
  if (unit_price < 1 && !(isStandard && typed === '')) report('price', texts.checkPrice)
  if (unit_price > mostPrice) report('price', messages.purchase.checkPrice)
  const quantity = !isCounted ? 1 : isStandard && typed === '' ? 0 : readQuantity(typed)
  if (Number.isNaN(quantity) || (quantity === 0 && !isStandard)) {
    report('quantity', texts.checkQuantity)
  }
  const for_pieces = Number(row.pieces || 1)
  if (for_pieces < 1 || for_pieces > 1_000_000) report('pieces', texts.checkPieces)
  return {
    part,
    name: isNamed ? name : null,
    quantity,
    unit_price,
    for_pieces,
    ...(isMeasured && row.unit ? { unit: row.unit as LengthUnit } : {}),
  } satisfies TypedItem
}

export function readTypedCosts(content: string) {
  const problems: Problems = {}
  const items: TypedItem[] = []
  const taken = new Set<string>()
  readCostRows(content).forEach((row, place) => {
    const report = (field: RowField, text: string) => {
      problems[place] = { [field]: text, ...problems[place] }
    }
    const item = readRow(row, report)
    if (!item) return
    const key = nameKey(item.part, item.name)
    if (item.name && taken.has(key)) report('name', texts.twice)
    taken.add(key)
    if (!problems[place]) items.push(item)
  })
  return { problems, items }
}

export function describeItems(content: string) {
  return readTypedCosts(content)
    .items.map(({ part, name, quantity, unit, unit_price }) => {
      const label = name || texts.parts[part].title
      const used = unit ? formatLength(quantity, unit) : showQuantity(quantity)
      const times = quantity === 1 && !unit ? '' : `${used} × `
      return `${label} ${times}${formatRupiah(unit_price)}`
    })
    .join(', ')
}
