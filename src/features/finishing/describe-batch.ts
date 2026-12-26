import type { HistoryTables } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import type { ReceivedModel } from '@/shared/stock/received-goods'
import { formatPieces, type StockLine } from '@/shared/stock/stock-lines'
import type { BatchItem } from './batch-requests'

const texts = messages.finishingBatch
const showPieces = (value: unknown) => formatPieces(Number(value))

export function groupByModel(items: BatchItem[]) {
  const codes = [...new Set(items.map(({ model_id }) => model_id))]
  return codes.map((id) => {
    const own = items.filter(({ model_id }) => model_id === id)
    return { id, code: own[0]?.model_code ?? '', items: own }
  })
}

export function colorLines(items: BatchItem[]): StockLine[] {
  const names = [...new Set(items.map(({ color_name }) => color_name))]
  return names.map((name) => {
    const own = items.filter(({ color_name }) => color_name === name)
    return {
      name,
      quantity: countSent(own),
      sizes: own.map(({ id, size_name, quantity }) => ({
        id,
        name: size_name,
        quantity,
      })),
    }
  })
}

export function sentModels(items: BatchItem[]): ReceivedModel[] {
  return groupByModel(items).map(({ id, code, items: own }) => ({
    id,
    code,
    colors: colorLines(own).map(({ name, sizes }) => ({
      name,
      sizes: sizes.map(({ id, name, quantity }) => ({ id, name, sent: quantity })),
    })),
  }))
}

export function countSent(items: BatchItem[]) {
  return items.reduce((sum, { quantity }) => sum + quantity, 0)
}

export function returnedItems(items: BatchItem[]) {
  return items.flatMap((item) =>
    item.received === null || item.received === item.quantity
      ? []
      : [
          {
            id: item.id,
            name: `${item.model_code}, ${item.color_name}, ${item.size_name}`,
            quantity: item.quantity - item.received,
          },
        ],
  )
}

export const batchHistory: HistoryTables = {
  finishing_batches: {
    added: texts.sent,
    removed: texts.removed,
    columns: {
      location_id: { label: texts.warehouse },
      note: { label: messages.purchase.noteShort },
      received_at: { label: texts.received, labelOnly: true },
    },
  },
  finishing_batch_items: {
    added: texts.itemSent,
    removed: texts.removed,
    columns: {
      product_item_id: { label: messages.stockCount.item },
      quantity: { label: messages.purchase.quantity, show: showPieces },
      received_quantity: { label: messages.delivery.itemReceived, labelOnly: true },
    },
  },
}
