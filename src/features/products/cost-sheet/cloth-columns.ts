import { createDirectory } from '@/shared/entry-table/directory'
import type { EntryColumn } from '@/shared/entry-table/entry-column'
import type { EntryRow } from '@/shared/entry-table/entry-rows'
import { type LengthUnit, toYards } from '@/shared/fabrics/fabric-length'
import { unitDirectory } from '@/shared/fabrics/unit-directory'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { type CostName, namesFor } from '../cost-form/cost-names'
import { nameKey, readQuantity } from '../cost-form/typed-costs'
import type { CostedModels } from './cost-rows'

const texts = messages.costSheet
const lengthTexts = messages.fabricLength

export type ClothContext = { models: CostedModels; names: CostName[] }

export function readCloth(row: EntryRow, { models, names }: ClothContext) {
  const model = models.find(row.model ?? '')
  const main = model?.fabric_name ?? ''
  const name = (row.name ?? '').trim() || main
  const isNamed = (other: string) => nameKey('', other) === nameKey('', name)
  const known = namesFor('fabric', names).find((one) => isNamed(one.name))
  const isRecorded = isNamed(main)
    ? model?.recorded.includes('fabric')
    : (known?.is_lining ?? true) && model?.recorded.includes('lining')
  const isPanel = known?.unit === 'panel'
  const typedUnit = (row.unit ?? '').trim()
  const unit: LengthUnit | undefined = typedUnit
    ? isPanel
      ? undefined
      : unitDirectory.find(typedUnit)?.id
    : isPanel
      ? 'panel'
      : 'yard'
  return {
    model,
    name,
    isRecorded,
    isPanel,
    unit,
    quantity: readQuantity(row.quantity),
    forPieces: Number(row.for_pieces?.trim() || 1),
    price: Number(row.price?.trim() || known?.price || 0),
    knownPrice: known?.price ?? undefined,
  }
}

function describeEach(row: EntryRow, context: ClothContext) {
  const { unit, quantity, forPieces, price } = readCloth(row, context)
  if (!unit || !(quantity > 0) || !(forPieces > 0) || price === 0) return undefined
  const each = Math.round((toYards(quantity, unit) * price) / forPieces)
  return messages.costForm.each.replace('{amount}', formatRupiah(each))
}

export function clothColumns(context: ClothContext): EntryColumn[] {
  const { models, names } = context
  const fabrics = createDirectory(
    namesFor('fabric', names).map(({ name }) => ({ id: name, label: name })),
  )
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
      id: 'name',
      label: texts.clothName,
      headings: ['Kain', 'Puring', 'Nama bahan', 'Nama puring', 'Bahan'],
      kind: 'choice',
      directory: () => fabrics,
      detail(row) {
        const main = models.find(row.model ?? '')?.fabric_name
        return main && !row.name?.trim()
          ? texts.mainFabric.replace('{name}', main)
          : undefined
      },
    },
    {
      id: 'quantity',
      label: messages.costForm.used,
      headings: ['Terpakai', 'Jumlah'],
      kind: 'quantity',
      unit: (row) =>
        readCloth(row, context).isPanel ? lengthTexts.short.panel : undefined,
    },
    {
      id: 'unit',
      label: lengthTexts.unit,
      headings: ['Diukur dalam', 'Ukuran'],
      kind: 'choice',
      directory: () => unitDirectory,
      isShort: true,
      isHalf: true,
      detail: (row) => describeEach(row, context),
    },
    {
      id: 'for_pieces',
      label: lengthTexts.forPieces,
      headings: ['Untuk', 'Untuk baju', 'Untuk pcs'],
      kind: 'pieces',
      hint: () => '1',
    },
    {
      id: 'price',
      label: texts.clothPrice,
      headings: ['Harga', 'Harga per yard atau panel', 'Harga yard'],
      kind: 'money',
      isHalf: true,
      hint(row) {
        const { knownPrice } = readCloth(row, context)
        return knownPrice ? formatNumber(knownPrice) : undefined
      },
    },
  ]
}
