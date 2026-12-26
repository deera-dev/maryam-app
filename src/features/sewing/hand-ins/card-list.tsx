import { messages } from '@/shared/messages'
import { CardLine } from './card-line'
import type { HandInMode, ListedCard } from './listed-cards'
import type { useCardList } from './use-card-list'

const texts = messages.handIns

type CardListProps = {
  list: ReturnType<typeof useCardList>
  mode: HandInMode
  chosenMaker: string | null
  problem: string
}

export function CardList({ list, mode, chosenMaker, problem }: CardListProps) {
  const { cards } = list
  const problemOf = ({ number, isHandedIn }: ListedCard) => {
    if (problem.startsWith(`${number}: `)) return problem
    return isHandedIn && mode === 'only_hand_in' ? texts.onlyInspected : null
  }

  if (cards.length === 0) {
    return (
      <p className={problem ? 'text-destructive' : 'text-muted-foreground'}>
        {texts.empty}
      </p>
    )
  }
  return (
    <ul aria-label={texts.list} className="panel overflow-hidden">
      {cards.map((card) => (
        <CardLine
          key={card.id}
          card={card}
          mode={mode}
          chosenMaker={chosenMaker}
          problem={problemOf(card)}
          onChange={(changes) => list.change(card.id, changes)}
          onRemove={() => list.remove(card.id)}
        />
      ))}
    </ul>
  )
}
