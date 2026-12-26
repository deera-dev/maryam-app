import { Link } from '@tanstack/react-router'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { cardListClasses, RecordRow } from '@/shared/records/record-row'
import { Button } from '@/shared/ui/button'
import { describeMaker } from '../maker-field'
import type { FoundCard } from './hand-in-requests'
import type { Notice, useCardFinder } from './use-card-finder'

const texts = messages.handIns

type FoundCardsProps = Pick<
  ReturnType<typeof useCardFinder>,
  'notice' | 'last' | 'matches'
> & { onPick: (card: FoundCard) => void }

export function FoundCards({ notice, last, matches, onPick }: FoundCardsProps) {
  return (
    <>
      <p role="status" className="empty:hidden">
        {last ? texts.added.replace('{card}', last) : null}
      </p>
      {notice ? <RefusedCard notice={notice} /> : null}
      {matches.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="title text-xl">{texts.pickCard}</h2>
          <ul aria-label={texts.pickCard} className={cardListClasses}>
            {matches.map((card) => (
              <li key={card.id} className="panel press overflow-hidden">
                <button
                  type="button"
                  className="flex min-h-21 w-full items-center gap-3.5 px-4 py-3 text-left outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset"
                  onClick={() => onPick(card)}
                >
                  <RecordRow
                    name={`${card.model_code} · ${card.size_name}`}
                    detail={`${card.number} · ${describeMaker(card.maker_code, card.maker_name)}`}
                    amount={{ value: formatNumber(card.remaining), unit: 'pcs' }}
                  />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  )
}

function RefusedCard({ notice }: { notice: Notice }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4">
      <p role="status" className="min-w-0 break-words text-destructive">
        {notice.text}
      </p>
      {notice.cardId ? (
        <Button asChild variant="link" size="inline">
          <Link to="/sewing-cards/$cardId" params={{ cardId: notice.cardId }}>
            {texts.openCard}
          </Link>
        </Button>
      ) : null}
    </div>
  )
}
