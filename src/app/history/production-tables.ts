import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'

const texts = messages.historyList
const inspection = messages.inspection
const defect = messages.finishingDefect

const showDay = (value: unknown) => formatDay(String(value))
const showPieces = (value: unknown) => formatPieces(Number(value))
export const showFrom = (names: Record<string, string>) => (value: unknown) =>
  names[String(value)] ?? String(value)

const wageColumns = {
  level: {
    label: messages.wageRate.level,
    show: showFrom(messages.wageRate.levels),
  },
  own_wage: {
    label: texts.ownWage,
    show: (value: unknown) => formatRupiah(Number(value)),
  },
}

export const productionTables: HistoryTables = {
  fiscal_periods: {
    added: texts.periodAdded,
    removed: texts.periodRemoved,
    columns: {
      name: { label: messages.productModel.period },
      starts_on: { label: messages.list.from, show: showDay },
      ends_on: { label: messages.list.until, show: showDay },
    },
  },
  product_model_wages: {
    added: texts.modelWageSet,
    removed: texts.modelWageRemoved,
    columns: wageColumns,
  },
  work_order_wages: {
    added: texts.orderWageSet,
    removed: texts.orderWageRemoved,
    columns: wageColumns,
  },
  inspection_items: {
    added: inspection.rounds,
    removed: texts.inspectionResultRemoved,
    columns: {
      outcome: { label: inspection.outcome, show: showFrom(inspection.outcomes) },
      reject_reason_id: { label: inspection.reason },
      quantity: { label: messages.purchase.quantity, show: showPieces },
    },
    quiet: ['sewing_card_item_id'],
  },
  finishing_defects: {
    added: texts.defectRecorded,
    removed: texts.defectRemoved,
    voided: texts.defectVoided,
    columns: {
      product_item_id: { label: defect.item },
      quantity: { label: messages.purchase.quantity, show: showPieces },
      outcome: { label: inspection.outcome, show: showFrom(defect.outcomes) },
      reject_reason_id: { label: inspection.reason },
      sewing_card_id: { label: defect.card },
      found_on: { label: defect.day, show: showDay },
      note: { label: messages.purchase.noteShort },
      returned_on: { label: defect.returned, show: showDay },
    },
  },
  stock_movements: {
    added: messages.stock.short,
    removed: messages.delivery.removed,
    columns: {
      product_item_id: { label: messages.stockCount.item },
      quantity: {
        label: messages.purchase.quantity,
        show: (value) => `${Number(value) > 0 ? '+' : ''}${formatNumber(Number(value))}`,
      },
      location_id: { label: messages.location.title },
    },
  },
}
