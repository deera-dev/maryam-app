import { Link } from '@tanstack/react-router'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import type { CardRow } from './card-requests'
import { CardStatusBadge } from './card-status'
import { describeMaker } from './maker-field'

const texts = messages.sewingCard

function describeAge(days: number | null) {
  return days ? texts.daysOut.replace('{days}', formatNumber(days)) : null
}

export function SewingCardRow({ card }: { card: CardRow }) {
  return (
    <Link to="/sewing-cards/$cardId" params={{ cardId: card.id }} className={rowClasses}>
      <RecordRow
        name={`${card.model_code} · ${card.size_name}`}
        detail={[
          card.number,
          messages.cutting.pieces.replace('{amount}', formatNumber(card.quantity)),
          describeMaker(card.maker_code, card.maker_name),
          describeAge(card.days_out),
        ]
          .filter(Boolean)
          .join(' · ')}
        badge={
          <CardStatusBadge status={card.status} isInspected={card.is_inspected} />
        }
      />
    </Link>
  )
}
