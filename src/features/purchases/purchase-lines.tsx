import { formatNumber, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { Purchase } from './purchase-requests'

const units: Record<string, string> = {
  ...messages.fabric.units,
  ...messages.supply.units,
}

export type PurchaseLine = Purchase['lines'][number]

export const unitOf = ({ unit }: PurchaseLine) => (units[unit] ?? '').toLowerCase()

export const nameOfLine = ({ name, detail }: PurchaseLine) => joinFacts([name, detail])

function describePrice(line: PurchaseLine) {
  const { unit_price, total_price } = line
  return joinFacts([
    line.code,
    line.is_unpriced && messages.openingMaterial.unpriced,
    total_price !== null && formatRupiah(total_price),
    unit_price !== null &&
      messages.purchase.unitPrice
        .replace('{price}', formatRupiah(unit_price))
        .replace('{unit}', unitOf(line)),
  ])
}

export function PurchaseLines({
  purchase,
  label,
}: {
  purchase: Purchase
  label: string
}) {
  return (
    <ul aria-label={label} className="panel px-4">
      {purchase.lines.map((line) => (
        <li key={line.id} className="flex flex-col gap-1 border-b py-3 last:border-b-0">
          <span className="break-words font-bold">{nameOfLine(line)}</span>
          <span className="font-semibold">
            {`${formatNumber(line.quantity)} ${unitOf(line)}`}
          </span>
          <span className="break-words text-muted-foreground">{describePrice(line)}</span>
        </li>
      ))}
    </ul>
  )
}
