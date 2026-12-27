import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { cuttingWageHistory } from './cutting-wage-history'

const texts = messages.productModel
const costTexts = messages.costForm
const partNames: Record<string, string> = {
  ...costTexts.oldParts,
  ...Object.fromEntries(
    Object.entries(costTexts.parts).map(([part, { title }]) => [part, title]),
  ),
}
const showPart = (value: unknown) => partNames[String(value)] ?? String(value)
const showMoney = (value: unknown) => formatRupiah(Number(value))
const showYes = (value: unknown) =>
  value ? messages.productModelCost.unused : messages.productModelCost.used
const showUnit = (value: unknown) =>
  messages.fabricLength.short[value as keyof typeof messages.fabricLength.short]
const showDay = (value: unknown) => formatDay(String(value))

export const modelHistoryTables: HistoryTables = {
  product_models: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      code: { label: messages.cutting.code },
      cutter_id: { label: messages.cutter.title },
      cut_on: {
        label: messages.cutting.date,
        show: showDay,
      },
      main_fabric_id: { label: messages.cutting.mainFabric },
      note: { label: messages.purchase.noteShort },
      photo_path: {
        label: messages.history.changed.replace('{name}', messages.product.photo),
        labelOnly: true,
      },
    },
    quiet: [
      'fiscal_period_id',
      'sequence_number',
      'repeat_number',
      'short_code',
      'is_counted_by_cards',
    ],
  },
  product_prices: {
    added: messages.product.prices,
    removed: messages.product.prices,
    columns: {
      size_id: { label: messages.size.title },
      price: {
        label: messages.product.prices,
        show: (value) => formatRupiah(Number(value)),
      },
    },
  },
  product_minimums: {
    added: messages.productMinimum.title,
    removed: messages.productMinimum.title,
    columns: {
      size_id: { label: messages.size.title },
      minimum_quantity: {
        label: messages.productMinimum.short,
        show: (value) => formatNumber(Number(value)),
      },
    },
  },
  cutting_results: {
    added: messages.cutting.results,
    removed: messages.cutting.results,
    isShort: true,
    columns: {
      fabric_colorway_id: { label: messages.color.title },
      size_id: { label: messages.size.title },
      quantity: {
        label: messages.purchase.quantity,
        show: (value) =>
          messages.cutting.pieces.replace('{amount}', formatNumber(Number(value))),
      },
    },
  },
  supply_usages: {
    added: messages.supplyUsage.added,
    removed: messages.supplyUsage.removed,
    voided: messages.supplyUsage.voided,
    isShort: true,
    columns: {
      supply_id: { label: messages.supply.title },
      quantity: {
        label: messages.purchase.quantity,
        show: (value) => formatNumber(Number(value)),
      },
      used_on: { label: messages.supplyUsage.date, show: showDay, isOnlyChange: true },
      note: { label: messages.purchase.noteShort, isOnlyChange: true },
    },
  },
  finishing_work_logs: {
    added: messages.finishingWork.recorded,
    removed: messages.finishingWork.removed,
    voided: messages.finishingWork.voided,
    isShort: true,
    columns: {
      finishing_task_id: { label: messages.finishingWork.task },
      worker_id: { label: messages.finishingWork.worker },
      quantity: {
        label: messages.purchase.quantity,
        show: (value) =>
          messages.cutting.pieces.replace('{amount}', formatNumber(Number(value))),
      },
      rate: { label: messages.sewingCard.wage, show: showMoney, isOnlyChange: true },
      corrected_rate: {
        label: messages.correction.rate,
        show: showMoney,
        isOnlyChange: true,
      },
      worked_on: { label: messages.finishingWork.day, show: showDay, isOnlyChange: true },
      wage_payment_id: { label: messages.sewingCard.onSlip, isOnlyChange: true },
      note: { label: messages.purchase.noteShort, isOnlyChange: true },
    },
    quiet: ['corrected_on'],
  },
  product_model_costs: {
    added: messages.productModelCost.typed,
    removed: messages.productModelCost.removed,
    columns: {
      known_cost: { label: messages.productModelCost.knownShort, show: showMoney },
      without_supplies: {
        label: messages.productModelCost.supply,
        show: showYes,
      },
      without_finishing: {
        label: messages.productModelCost.finishing,
        show: showYes,
      },
      note: { label: messages.purchase.noteShort },
    },
    quiet: ['basis', 'lining_cost', 'embroidery_cost'],
  },
  product_model_cost_items: {
    added: costTexts.typed,
    removed: costTexts.removed,
    isShort: true,
    columns: {
      part: { label: costTexts.part, show: showPart },
      name: { label: costTexts.name },
      quantity: {
        label: costTexts.eachPiece,
        show: (value) => formatNumber(Number(value)),
        isOnlyChange: true,
      },
      unit: { label: messages.fabricLength.unit, show: showUnit, isOnlyChange: true },
      unit_price: { label: costTexts.cost, show: showMoney },
      for_pieces: {
        label: costTexts.forPieces,
        show: (value) => formatNumber(Number(value)),
        isOnlyChange: true,
      },
    },
    quiet: ['sort_order'],
  },
  ...cuttingWageHistory,
  fabric_usages: {
    added: texts.fabricUsed,
    removed: texts.fabricUsed,
    isShort: true,
    columns: {
      fabric_lot_id: { label: messages.fabricLot.title },
      quantity: {
        label: messages.purchase.quantity,
        show: (value) => formatNumber(Number(value)),
      },
    },
  },
}
