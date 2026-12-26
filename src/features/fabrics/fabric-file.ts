import { fabricName } from '@/shared/fabrics/fabric-names'
import type { FabricRow } from '@/shared/fabrics/fabric-queries'
import { activeOrArchived, type FileRows, fileRows } from '@/shared/list/list-file'
import { messages } from '@/shared/messages'

const texts = messages.fabric

type ColorLine = { fabric: FabricRow; color: FabricRow['colors'][number] | null }

export function fabricFileRows(fabrics: FabricRow[]): FileRows {
  const rows = fabrics.flatMap((fabric): ColorLine[] =>
    fabric.colors.length > 0
      ? fabric.colors.map((color) => ({ fabric, color }))
      : [{ fabric, color: null }],
  )
  return fileRows<ColorLine>(
    [
      [texts.title, ({ fabric }) => fabricName(fabric)],
      [texts.shortCode, ({ fabric }) => fabric.short_code],
      [texts.type, ({ fabric }) => fabric.type_name],
      [texts.supplier, ({ fabric }) => fabric.supplier_name],
      [texts.colors, ({ color }) => color?.name ?? null],
      [texts.stock, ({ fabric, color }) => (color ? color.remaining : fabric.remaining)],
      [texts.unit, ({ fabric }) => texts.units[fabric.unit]],
      [texts.lowestPrice, ({ color }) => color?.lowest_price ?? null],
      [texts.highestPrice, ({ color }) => color?.highest_price ?? null],
      [texts.lastPrice, ({ fabric }) => fabric.last_price],
      [messages.settings.statusLabel, ({ fabric }) => activeOrArchived(fabric)],
    ],
    rows,
  )
}
