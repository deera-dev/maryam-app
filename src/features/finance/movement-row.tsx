import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { cn } from '@/shared/cn'
import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { StatusBadge } from '@/shared/ui/status-badge'
import type { CashMovement } from './cash-requests'
import { describeAbout, sourcePage } from './movement-source'

const texts = messages.cash

export function MovementBadge({ movement }: { movement: CashMovement }) {
  if (movement.is_reversed) return <StatusBadge status="voided" />
  return movement.is_reversal ? (
    <StatusBadge status="draft" label={texts.reversal} />
  ) : null
}

function SourceLink(props: { movement: CashMovement; children: ReactNode }) {
  const page = sourcePage(props.movement)
  return page ? (
    <Link {...page} className={rowClasses}>
      {props.children}
    </Link>
  ) : (
    <div className="flex min-h-21 items-center py-3">{props.children}</div>
  )
}

export function MovementRow({ movement }: { movement: CashMovement }) {
  const { amount, is_reversed: isReversed } = movement
  const about = describeAbout(movement)
  return (
    <SourceLink movement={movement}>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="min-w-0 break-words font-bold text-lg leading-tight tracking-tight">
            {movement.category_name}
          </span>
          <span className={cn('title ml-auto text-xl', isReversed && 'line-through')}>
            {`${amount > 0 ? '+' : '-'} ${formatRupiah(Math.abs(amount))}`}
          </span>
        </span>
        {about ? <span className="break-words font-semibold">{about}</span> : null}
        <span className="break-words text-muted-foreground">
          {joinFacts([
            formatDay(movement.occurred_on),
            movement.document_number,
            movement.recorded_by_name,
          ])}
        </span>
        <span className="flex flex-wrap items-center gap-2">
          <span className="break-words">
            {texts.balanceAfter
              .replace('{account}', movement.cash_account_name)
              .replace('{amount}', formatRupiah(movement.balance))}
          </span>
          <MovementBadge movement={movement} />
        </span>
      </span>
    </SourceLink>
  )
}
