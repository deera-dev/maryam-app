import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { formatDayAndTime, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { describeSizes } from '@/shared/stock/stock-lines'
import type { StockMovement } from './stock-requests'

const texts = messages.stockMovement

type SourceLinkProps = { movement: StockMovement; children: ReactNode }

function SourceLink({ movement, children }: SourceLinkProps) {
  const { source_type, source_id } = movement
  if (source_type === 'opening_stock') {
    return (
      <Link
        to="/stock/openings/$openingId"
        params={{ openingId: source_id }}
        className={rowClasses}
      >
        {children}
      </Link>
    )
  }
  if (source_type === 'stock_count') {
    return (
      <Link
        to="/stock/counts/$countId"
        params={{ countId: source_id }}
        className={rowClasses}
      >
        {children}
      </Link>
    )
  }
  if (source_type === 'delivery_note') {
    return (
      <Link
        to="/deliveries/$deliveryId"
        params={{ deliveryId: source_id }}
        className={rowClasses}
      >
        {children}
      </Link>
    )
  }
  return <div className="flex min-h-21 items-center gap-3.5 py-3">{children}</div>
}

export function MovementRow({ movement }: { movement: StockMovement }) {
  const source = texts.sources[movement.source_type]
  const facts = [
    movement.document_number,
    formatDayAndTime(movement.moved_at),
    movement.created_by_name,
  ]
  return (
    <SourceLink movement={movement}>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="break-words font-bold text-lg leading-tight tracking-tight">
          {[movement.model_code, movement.period_label].filter(Boolean).join(' · ')}
        </span>
        <span className="break-words font-semibold">
          {`${movement.is_reversal ? texts.reversal.replace('{source}', source) : source}, ${movement.location_name}`}
        </span>
        {movement.lines.map((line) => (
          <span key={line.name} className="break-words">
            {`${line.name}: ${describeSizes(line)}`}
          </span>
        ))}
        <span className="break-words text-muted-foreground">
          {facts.filter(Boolean).join(' · ')}
        </span>
      </span>
      <span className="title shrink-0 text-2xl">
        {`${movement.quantity > 0 ? '+' : '-'}${formatNumber(Math.abs(movement.quantity))}`}
      </span>
    </SourceLink>
  )
}
