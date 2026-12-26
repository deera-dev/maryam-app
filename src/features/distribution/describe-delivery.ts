import { formatNumber } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { ReceivedModel } from '@/shared/stock/received-goods'
import type { DeliveredModel } from './delivery-requests'

const texts = messages.delivery

export function describeRoute({
  from_name,
  to_name,
}: {
  from_name: string
  to_name: string
}) {
  return texts.route.replace('{from}', from_name).replace('{to}', to_name)
}

export type SentItem = { color_name: string; size_name: string; sent: number }

export function groupItems<Item extends SentItem>(items: Item[]) {
  const names = [...new Set(items.map(({ color_name }) => color_name))]
  return names.map((name) => {
    const sizes = items.filter(({ color_name }) => color_name === name)
    return { name, sizes, sent: sizes.reduce((sum, { sent }) => sum + sent, 0) }
  })
}

export function sentModels(models: DeliveredModel[]): ReceivedModel[] {
  return models.map(({ id, code, period_label, items }) => ({
    id,
    code: joinFacts([code, period_label]),
    colors: groupItems(items).map(({ name, sizes }) => ({
      name,
      sizes: sizes.map(({ id, size_name, sent }) => ({ id, name: size_name, sent })),
    })),
  }))
}

export function describeSent(sizes: SentItem[]) {
  return sizes.map(({ size_name, sent }) => `${size_name} ${formatNumber(sent)}`)
}

export function describeAmounts(sent: number, received: number) {
  return texts.amounts
    .replace('{sent}', formatNumber(sent))
    .replace('{received}', formatNumber(received))
}

export function openDifferences(models: DeliveredModel[]) {
  return models.flatMap(({ code, items }) =>
    items.flatMap((item) =>
      item.received === null || item.received === item.sent
        ? []
        : [
            {
              ...item,
              code,
              received: item.received,
              name: `${code}, ${item.color_name}, ${item.size_name}`,
            },
          ],
    ),
  )
}
export type DeliveryDifference = ReturnType<typeof openDifferences>[number]
