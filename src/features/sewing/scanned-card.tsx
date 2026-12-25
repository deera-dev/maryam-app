import { Link } from '@tanstack/react-router'
import { formatDay, formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import type { SewingCard } from './card-requests'
import { CardStatusBadge } from './card-status'
import { HandInForm } from './hand-in-form'
import { CardInspection } from './inspections/card-inspection'
import type { KeptMaker } from './kept-maker'
import { describeMaker } from './maker-field'

const texts = messages.scan

type ScannedCardProps = {
  card: SewingCard
  keptMaker: KeptMaker | null
  onKeepMaker: (maker: KeptMaker) => void
  onDone: () => void
}

export function ScannedCard(props: ScannedCardProps) {
  const { card, keptMaker, onKeepMaker, onDone } = props
  const colors = card.colors.map(({ name }) => name).join(', ')
  const facts = [
    card.number,
    colors,
    card.handed_in_on
      ? `${messages.sewingCard.handedInOn} ${formatDay(card.handed_in_on)}, ${describeMaker(card.maker_code, card.maker_name)}`
      : null,
    card.incomplete_note,
  ]

  return (
    <section aria-label={card.number} className="panel flex flex-col gap-5 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col items-start gap-1">
          <h2 className="title break-words text-2xl">
            {`${card.model_code} · ${card.size_name}`}
          </h2>
          {facts.filter(Boolean).map((fact) => (
            <p key={fact} className="break-words text-muted-foreground">
              {fact}
            </p>
          ))}
          <CardStatusBadge status={card.status} />
        </div>
        <p className="title shrink-0 text-3xl">
          {messages.cutting.pieces.replace('{amount}', formatNumber(card.quantity))}
        </p>
      </div>
      {card.status === 'at_sewer' ? (
        <HandInForm
          card={card}
          keptMaker={keptMaker}
          onSaved={(maker) => {
            onKeepMaker(maker)
            onDone()
          }}
        />
      ) : null}
      {card.handed_in_on ? <CardInspection card={card} onFinished={onDone} /> : null}
      <div className="flex flex-wrap gap-3 border-t pt-4">
        <Button variant="outline" onClick={onDone}>
          {texts.another}
        </Button>
        <Button asChild variant="link">
          <Link to="/sewing-cards/$cardId" params={{ cardId: card.id }}>
            {messages.sewingCard.title}
          </Link>
        </Button>
      </div>
    </section>
  )
}
