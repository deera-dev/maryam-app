import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.fabric

export const fabricHistoryTables: HistoryTables = {
  fabrics: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      name: { label: texts.name },
      short_code: { label: texts.shortCode },
      supplier_id: { label: texts.supplier },
      vendor_code: { label: texts.vendorCodeShort },
      fabric_type_id: { label: texts.type },
      unit: {
        label: texts.unit,
        show: (value) => texts.units[value as keyof typeof texts.units],
      },
    },
  },
  fabric_colorways: {
    added: texts.colorAdded,
    removed: texts.colorRemoved,
    columns: {
      color_id: { label: messages.color.title },
      code: { label: texts.colorNumber },
    },
  },
}
