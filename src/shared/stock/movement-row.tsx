import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDayAndTime, formatNumber } from '@/shared/format'
import { rowClasses } from '@/shared/records/record-row'
import type { StockMovement } from './movement-queries'
import { describeSource, sourcePage } from './movement-source'
import { describeSizes } from './stock-lines'

type SourceLinkProps = { movement: StockMovement; children: ReactNode }

function SourceLink({ movement, children }: SourceLinkProps) {
  const { brand } = useCurrentStaff()
  const page = sourcePage(movement, brand)
  if (page) {
    return (
      <Link {...page} className={rowClasses}>
        {children}
      </Link>
    )
  }
  return <div className="flex min-h-21 items-center gap-3.5 py-3">{children}</div>
}

export function MovementRow({ movement }: { movement: StockMovement }) {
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
          {`${describeSource(movement)}, ${movement.location_name}`}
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
