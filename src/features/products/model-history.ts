import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'

const texts = messages.productModel

export const modelHistoryTables: HistoryTables = {
  product_models: {
    added: texts.added,
    removed: texts.removed,
    columns: {
      code: { label: messages.cutting.code },
      cutter_id: { label: messages.cutter.title },
      cut_on: {
        label: messages.cutting.date,
        show: (value) => formatDay(String(value)),
      },
      main_fabric_id: { label: messages.cutting.mainFabric },
      note: { label: messages.purchase.noteShort },
      photo_path: {
        label: messages.history.changed.replace('{name}', messages.product.photo),
        labelOnly: true,
      },
    },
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
    },
  },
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
