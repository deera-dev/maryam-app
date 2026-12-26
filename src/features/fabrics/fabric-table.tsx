import type { Database } from '@/lib/database.types'
import { fabricName } from '@/shared/fabrics/fabric-names'
import { priceHeading, priceOfColors } from '@/shared/fabrics/fabric-price'
import type { FabricRow } from '@/shared/fabrics/fabric-queries'
import { formatDay, formatNumber } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { ArchivedBadge } from '@/shared/records/archived-badge'

const texts = messages.fabric
const shownColors = 6

function describeColors({ colors }: FabricRow) {
  const hidden = colors.length - shownColors
  return joinFacts([
    ...colors
      .slice(0, shownColors)
      .map(({ name, remaining }) => `${name} ${formatNumber(remaining)}`),
    hidden > 0 && texts.moreColors.replace('{amount}', formatNumber(hidden)),
  ])
}

const unitOf = ({ unit }: FabricRow) => texts.units[unit].toLowerCase()

export const fabricTable: ListTable<
  FabricRow,
  Database['public']['Enums']['fabric_sort']
> = {
  label: texts.title,
  sort: 'code',
  name: fabricName,
  detail: ({ short_code, type_name }) => joinFacts([short_code, type_name]),
  badge: ({ archived_at }) => (archived_at ? <ArchivedBadge /> : null),
  page: ({ id }) => ({ to: '/fabrics/$fabricId', params: { fabricId: id } }),
  columns: [
    { id: 'supplier', label: texts.supplier, text: ({ supplier_name }) => supplier_name },
    { id: 'colors', label: texts.colorsLeft, text: describeColors, hasOwnLine: true },
    {
      id: 'remaining',
      label: texts.stock,
      sort: 'stock',
      amount: ({ remaining }) => remaining,
      unit: unitOf,
    },
    {
      id: 'price',
      label: messages.receiveFabric.prices.yard,
      labelFor: priceHeading,
      amount: ({ colors }) => priceOfColors(colors).lowest_price,
      until: ({ colors }) => priceOfColors(colors).highest_price,
      missing: ({ colors }) =>
        priceOfColors(colors).is_unpriced ? texts.unpriced : null,
    },
    {
      id: 'capital',
      label: texts.unusedCapital,
      amount: ({ unused_capital }) => unused_capital,
    },
    {
      id: 'purchased',
      label: texts.lastPurchase,
      sort: 'last_purchase',
      text: ({ last_purchased_on }) => last_purchased_on && formatDay(last_purchased_on),
      isNamed: true,
    },
  ],
}
