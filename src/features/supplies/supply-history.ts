import { formatNumber } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.supply

export const supplyHistoryTables: HistoryTables = {
  supplies: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      name: { label: texts.name },
      code: { label: texts.codeShort },
      supply_type_id: { label: texts.type },
      unit: {
        label: texts.unit,
        show: (value) => texts.units[value as keyof typeof texts.units],
      },
      minimum_quantity: {
        label: texts.minimumShort,
        show: (value) => formatNumber(Number(value)),
      },
    },
  },
}
