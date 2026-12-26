import { X } from 'lucide-react'
import { memo } from 'react'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { CardFaults } from './card-faults'
import { FlagButton } from './flag-button'
import { countFaults, type HandInMode, type ListedCard } from './listed-cards'

const texts = messages.handIns

export type CardLineProps = {
  card: ListedCard
  mode: HandInMode
  chosenMaker: string | null
  problem: string | null
  onChange: (changes: Partial<ListedCard>) => void
  onRemove: () => void
}

function isSameLine(before: CardLineProps, after: CardLineProps) {
  return (
    before.mode === after.mode &&
    before.chosenMaker === after.chosenMaker &&
    before.problem === after.problem &&
    JSON.stringify(before.card) === JSON.stringify(after.card)
  )
}

export const CardLine = memo(ShownLine, isSameLine)

function ShownLine(props: CardLineProps) {
  const { card, mode, chosenMaker, problem, onChange, onRemove } = props
  const isInspected = mode === 'inspect'
  const isFaulty = isInspected && !card.isIncomplete && card.faults.length > 0
  const isFlagged = card.isIncomplete || isFaulty

  return (
    <li
      aria-label={card.number}
      className="flex flex-col gap-3 border-b px-4 py-3 last:border-b-0"
    >
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="break-words font-bold text-lg leading-tight">{card.name}</span>
          <span className="break-words text-muted-foreground">
            {[
              card.number,
              messages.cutting.pieces.replace('{amount}', formatNumber(card.pieces)),
              card.maker === chosenMaker ? null : card.maker,
              isInspected && card.isHandedIn ? texts.handedIn : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
        {isFlagged ? (
          <StatusBadge
            status="pending"
            label={
              isFaulty
                ? texts.faulty.replace('{amount}', formatNumber(countFaults(card)))
                : messages.sewingCard.isIncomplete
            }
          />
        ) : (
          <FlagButton card={card} mode={mode} onChange={onChange} />
        )}
        <Button
          variant="outline"
          size="sm"
          className="px-3.5"
          aria-label={texts.remove.replace('{number}', card.number)}
          onClick={onRemove}
        >
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      {problem ? (
        <p role="alert" className="break-words text-destructive">
          {problem}
        </p>
      ) : null}
      {isFlagged ? <CardFaults card={card} mode={mode} onChange={onChange} /> : null}
    </li>
  )
}
