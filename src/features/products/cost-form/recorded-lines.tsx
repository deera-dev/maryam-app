import { Link } from '@tanstack/react-router'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { formatSupply } from '@/shared/supplies/supply-names'
import { eachPiece } from '../cost-lines'
import type { Source } from '../cost-parts'
import type { CostPart, ProductCosts } from '../cost-requests'

const texts = messages.costForm

type Line = { id: string; name: string; sum: string; total: number | null }

const times = (many: string, each: number, total: number) =>
  `${many} × ${formatRupiah(each)} = ${formatRupiah(total)}`

export function recordedLines(cost: ProductCosts, part: CostPart): Line[] {
  const { records, pieces, cutting_rate, cutting_spreads, finishing_tasks } = cost
  if (part === 'fabric') {
    return records.fabric.map(({ name, color, unit, quantity, unit_price, total }) => {
      const used = `${formatNumber(quantity)} ${messages.fabric.units[unit].toLowerCase()}`
      return {
        id: `${name}-${color}-${unit_price}`,
        name: `${name} · ${color}`,
        sum:
          unit_price === null || total === null ? used : times(used, unit_price, total),
        total,
      }
    })
  }
  if (part === 'supply') {
    return records.supply.map(({ name, unit, quantity, total }) => ({
      id: name,
      name,
      sum: [formatSupply(quantity, unit), total !== null && formatRupiah(total)]
        .filter(Boolean)
        .join(' = '),
      total,
    }))
  }
  if (part === 'cutting' && cutting_rate !== null) {
    const total = cutting_rate * pieces
    return [
      {
        id: 'cutting',
        name: messages.cuttingWage.spreads.replace('{amount}', String(cutting_spreads)),
        sum: times(formatPieces(pieces), cutting_rate, total),
        total,
      },
    ]
  }
  if (part === 'sewing') {
    return records.sewing.map(({ rate, quantity }) => ({
      id: String(rate),
      name: texts.sewn,
      sum: times(formatPieces(quantity), rate, rate * quantity),
      total: rate * quantity,
    }))
  }
  if (part === 'finishing') {
    return finishing_tasks.map(({ id, name, quantity, amount }) => ({
      id,
      name,
      sum: `${formatPieces(quantity)} = ${formatRupiah(amount)}`,
      total: amount,
    }))
  }
  return []
}

type RecordedLinesProps = {
  cost: ProductCosts
  part: CostPart
  name: string
  source: Source | undefined
}

export function RecordedLines({ cost, part, name, source }: RecordedLinesProps) {
  const lines = recordedLines(cost, part)
  if (lines.length === 0) return null
  return (
    <div className="flex flex-col gap-2 rounded-control bg-wash px-4 py-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <p className="font-semibold">{texts.fromRecords}</p>
        {source ? (
          <Link
            {...source}
            aria-label={messages.productModelCost.openPart.replace('{name}', name)}
            className="font-semibold text-primary underline underline-offset-4"
          >
            {texts.open}
          </Link>
        ) : null}
      </div>
      <ul className="flex flex-col gap-2">
        {lines.map((line) => (
          <li key={line.id}>
            <span className="flex flex-wrap items-baseline justify-between gap-x-4">
              <span className="min-w-0 break-words font-bold">{line.name}</span>
              <span className="font-bold">
                {line.total === null
                  ? texts.noPrice
                  : formatRupiah(eachPiece(line.total, cost.pieces) ?? 0)}
              </span>
            </span>
            <span className="block break-words text-muted-foreground">
              {line.sum}
              {line.total === null || cost.pieces === 0
                ? null
                : ` ${texts.sharedBy.replace('{pieces}', formatPieces(cost.pieces))}`}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
