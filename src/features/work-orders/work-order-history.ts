import { formatDay } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.workOrder

export const workOrderHistory: HistoryTables = {
  work_orders: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      code: { label: messages.cutting.code },
      cutter_id: { label: messages.cutter.title },
      main_fabric_id: { label: messages.cutting.mainFabric },
      ordered_on: { label: texts.date, show: (value) => formatDay(String(value)) },
      pattern_code: { label: texts.pattern },
      change_note: { label: texts.changeNote },
      note: { label: texts.note },
      photo_path: {
        label: messages.history.changed.replace('{name}', texts.photo),
        labelOnly: true,
      },
    },
    quiet: ['fiscal_period_id', 'sequence_number', 'repeat_number', 'short_code'],
  },
  work_order_sizes: {
    added: texts.sizeAdded,
    removed: texts.sizeRemoved,
    isShort: true,
    columns: { size_id: { label: messages.size.title } },
  },
  work_order_combinations: {
    added: texts.combinationAdded,
    removed: texts.combinationRemoved,
    isShort: true,
    columns: { fabric_id: { label: messages.fabric.title } },
  },
}
