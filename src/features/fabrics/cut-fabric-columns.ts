import type { EntryColumn } from '@/shared/entry-table/entry-column'
import type { EntryRow } from '@/shared/entry-table/entry-rows'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { isMainFabric } from './cut-fabric-rows'
import type { CutFabricContext } from './unfilled-models'

const texts = messages.cutFabric

export function cutFabricColumns(context: CutFabricContext): EntryColumn[] {
  const { models, fabrics } = context
  const fabricOf = ({ fabric = '' }: EntryRow) => fabrics.find(fabric)
  const cutOf = ({ model = '' }: EntryRow) => models.find(model)

  return [
    {
      id: 'model',
      label: messages.priceList.code,
      headings: ['Kode', 'Model', 'Artikel'],
      kind: 'choice',
      directory: () => models,
      carriesDown: true,
    },
    {
      id: 'fabric',
      label: messages.receiveFabric.fabric,
      headings: ['Kain', 'Nama bahan', 'Nama kain'],
      kind: 'choice',
      directory: () => fabrics,
    },
    {
      id: 'color',
      label: messages.color.title,
      headings: ['Nama warna', 'Motif'],
      kind: 'choice',
      directory: (row) => fabricOf(row)?.colors,
    },
    {
      id: 'quantity',
      label: texts.quantity,
      headings: ['Jumlah', 'Yard', 'Panel', 'Terpakai'],
      kind: 'quantity',
      unit(row) {
        const fabric = fabricOf(row)
        return fabric && messages.fabric.units[fabric.unit].toLowerCase()
      },
      hint(row) {
        const colorway = fabricOf(row)?.colors.find(row.color ?? '')
        if (!colorway) return undefined
        const remaining = models.remaining.get(colorway.id) ?? 0
        return texts.remaining.replace('{amount}', formatNumber(remaining))
      },
    },
    {
      id: 'pieces',
      label: texts.pieces,
      headings: ['Pcs', 'Hasil potong', 'Potong'],
      kind: 'pieces',
      hint(row) {
        const cut = cutOf(row)
        if (!cut || !isMainFabric(context, row)) return undefined
        return texts.ofTotal.replace('{amount}', formatNumber(cut.pieces))
      },
      isClosed: (row) =>
        cutOf(row)?.was_inspected === true ||
        (fabricOf(row) !== undefined && !isMainFabric(context, row)),
    },
  ]
}
