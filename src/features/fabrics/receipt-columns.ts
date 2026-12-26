import type { EntryColumn } from '@/shared/entry-table/entry-column'
import type { FabricUnit } from '@/shared/fabrics/fabric-queries'
import { messages } from '@/shared/messages'
import type { FabricDirectory } from './fabric-directory'

const texts = messages.receiveFabric

export type PriceUnit = FabricUnit | 'both'

export function priceUnitOf(units: Set<FabricUnit>): PriceUnit {
  if (units.size > 1) return 'both'
  return units.has('panel') ? 'panel' : 'yard'
}

export function receiptColumns(fabrics: FabricDirectory, unit: PriceUnit): EntryColumn[] {
  return [
    {
      id: 'fabric',
      label: texts.fabric,
      headings: ['Nama bahan', 'Kain', 'Nama kain', 'Kode', 'Kode bahan'],
      kind: 'choice',
      directory: () => fabrics,
      carriesDown: true,
    },
    {
      id: 'color',
      label: messages.color.title,
      headings: ['Nama warna', 'Motif'],
      kind: 'choice',
      directory: ({ fabric = '' }) => fabrics.find(fabric)?.colors,
    },
    {
      id: 'quantity',
      label: messages.purchase.quantity,
      headings: ['Qty', 'Jml', 'Yard', 'Panel', 'Meter', 'Banyak', 'Sisa', 'Stok'],
      kind: 'quantity',
    },
    {
      id: 'price',
      label: texts.prices[unit],
      headings: [...Object.values(texts.prices), 'Harga', 'Harga satuan'],
      kind: 'money',
    },
  ]
}
