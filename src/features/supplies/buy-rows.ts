import { plainText } from '@/shared/entry-table/directory'
import type { EntryColumn } from '@/shared/entry-table/entry-column'
import {
  addProblem,
  isBlankRow,
  type RowProblems,
  readRows,
} from '@/shared/entry-table/entry-rows'
import type { MissingItem } from '@/shared/entry-table/missing-panel'
import { messages } from '@/shared/messages'
import { readQuantity } from '@/shared/purchases/purchase-rules'
import { checkNewSupply, type NewSupplies } from './new-supplies'
import { type SupplyDirectory, unitName } from './supply-directory'

const texts = messages.buySupply

export type BoughtLine = { supply_id: string; quantity: number; price: number | null }

const priceColumns = {
  total_price: {
    label: texts.totalPrice,
    headings: ['Total', 'Harga total', 'Jumlah harga', 'Subtotal'],
  },
  unit_price: {
    label: messages.openingMaterial.unitPrice,
    headings: ['Harga', 'Harga per satuan', 'Harga satuan (Rp)'],
  },
}
export type PricedBy = keyof typeof priceColumns

export function buyColumns(
  supplies: SupplyDirectory,
  newSupplies: NewSupplies,
  pricedBy: PricedBy = 'total_price',
): EntryColumn[] {
  return [
    {
      id: 'supply',
      label: texts.supply,
      headings: ['Nama alat', 'Nama', 'Nama barang', 'Barang', 'Kode', 'Kode alat'],
      kind: 'choice',
      directory: () => supplies,
    },
    {
      id: 'quantity',
      label: messages.purchase.quantity,
      headings: ['Qty', 'Jml', 'Banyak', 'Banyaknya', 'Sisa', 'Stok'],
      kind: 'quantity',
      unit: ({ supply = '' }) => {
        const unit = (supplies.find(supply) ?? newSupplies[plainText(supply)])?.unit
        return unit ? unitName(unit) : undefined
      },
    },
    { id: pricedBy, ...priceColumns[pricedBy], kind: 'money' },
  ]
}

export function readBought(
  content: string,
  supplies: SupplyDirectory,
  newSupplies: NewSupplies,
  pricedBy: PricedBy = 'total_price',
) {
  const problems: RowProblems = {}
  const lines: BoughtLine[] = []
  const missing = new Map<string, MissingItem>()
  const usedKeys = new Set<string>()
  let skipped = 0

  readRows(content).forEach((row, place) => {
    if (isBlankRow(row)) return
    const { supply: typed = '', quantity: amount = '', [pricedBy]: typedPrice = '' } = row
    const report = (column: string, text: string, isMissing = false) =>
      addProblem(problems, place, column, { text, isMissing })

    const key = plainText(typed)
    const known = supplies.find(typed)
    const supply = known ?? newSupplies[key]
    if (!key) report('supply', messages.check.choose, true)
    else if (!supply) {
      missing.set(key, { key, label: typed.trim() })
      report('supply', messages.entryTable.unlisted)
    } else if (!known) usedKeys.add(key)

    if (key && !amount.trim() && !typedPrice) {
      skipped += 1
      return
    }
    const quantity = readQuantity(amount)
    const price = pricedBy === 'unit_price' && !typedPrice ? null : Number(typedPrice)
    const hasPrice = price === null || price > 0
    if (!(quantity > 0)) {
      report('quantity', messages.purchase.checkQuantity, !amount.trim())
    }
    if (!hasPrice) report(pricedBy, messages.purchase.checkPrice, !typedPrice)
    if (supply && quantity > 0 && hasPrice) {
      lines.push({ supply_id: supply.id, quantity, price })
    }
  })

  const added = [...usedKeys].flatMap((key) => newSupplies[key] ?? [])
  return {
    problems,
    lines,
    skipped,
    missing: [...missing.values()],
    usedKeys: [...usedKeys],
    added,
    addedProblems: Object.fromEntries(
      added.map((supply) => [supply.id, checkNewSupply(supply)]),
    ),
  }
}

export type Bought = ReturnType<typeof readBought>
