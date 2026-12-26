import { SaveBar } from '@/shared/drafts/save-bar'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { describeMaker } from '../maker-field'
import { readMaker } from './hand-in-rules'
import { addUp, type HandInMode, makersOf, readCards } from './listed-cards'
import type { HandInsForm } from './use-card-list'

const texts = messages.handIns

export function describeMakers(cards: string, maker: string) {
  const { code, name } = readMaker(maker)
  const makers = makersOf(readCards(cards), code ? describeMaker(code, name) : null)
  if (makers.includes(null)) return messages.sewingCard.noMaker
  return makers.length === 1
    ? makers[0]
    : texts.makers.replace('{amount}', formatNumber(makers.length))
}

export function describeTotal(cards: string, mode: HandInMode) {
  const { pieces, faults } = addUp(readCards(cards), mode)
  return [
    messages.cutting.pieces.replace('{amount}', formatNumber(pieces)),
    faults > 0 ? texts.faults.replace('{amount}', formatNumber(faults)) : null,
  ]
    .filter(Boolean)
    .join(', ')
}

export const describeCards = (cards: string) =>
  texts.cards.replace('{amount}', formatNumber(readCards(cards).length))

type HandInBarProps = { form: HandInsForm; mode: HandInMode; pending: boolean }

export function HandInBar({ form, mode, pending }: HandInBarProps) {
  const [cards, maker] = form.watch(['cards', 'maker'])
  if (readCards(cards).length === 0) return null
  return (
    <SaveBar
      pending={pending}
      total={
        <>
          <span className="title text-2xl">{describeCards(cards)}</span>
          <span className="break-words font-semibold leading-tight">
            {describeTotal(cards, mode)}
          </span>
          <span className="break-words font-semibold leading-tight">
            {describeMakers(cards, maker)}
          </span>
        </>
      }
    />
  )
}
