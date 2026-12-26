import type { ModelItem } from './stock-queries'

export type ColorGroup = {
  id: string
  name: string
  sizes: { id: string; name: string; itemId: string; quantity: number }[]
}

export function groupByColor(items: ModelItem[]) {
  const groups = new Map<string, ColorGroup>()
  for (const item of items) {
    const id = item.colorway_id ?? item.color_id ?? item.color_name
    const group = groups.get(id) ?? { id, name: item.color_name, sizes: [] }
    group.sizes.push({
      id: item.size_id,
      name: item.size_name,
      itemId: item.id,
      quantity: item.quantity,
    })
    groups.set(id, group)
  }
  return [...groups.values()]
}
