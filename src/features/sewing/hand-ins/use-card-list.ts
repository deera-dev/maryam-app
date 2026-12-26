import type { UseFormReturn } from 'react-hook-form'
import type { HandInInput, HandInOutput } from './hand-in-rules'
import { type ListedCard, mostCards, readCards } from './listed-cards'

export type HandInsForm = UseFormReturn<HandInInput, unknown, HandInOutput>
export type CardList = ReturnType<typeof useCardList>

export function useCardList(form: HandInsForm) {
  const now = () => readCards(form.getValues('cards'))

  function write(cards: ListedCard[]) {
    form.setValue('cards', JSON.stringify(cards), {
      shouldValidate: form.formState.isSubmitted,
    })
  }

  return {
    cards: readCards(form.watch('cards')),
    has: (id: string) => now().some((card) => card.id === id),
    add(wanted: ListedCard[]) {
      const listed = now()
      const missing = wanted.filter(({ id }) => !listed.some((card) => card.id === id))
      const added = missing.slice(0, Math.max(mostCards - listed.length, 0))
      if (added.length > 0) write([...added.toReversed(), ...listed])
      return added.length === missing.length
    },
    change(id: string, changes: Partial<ListedCard>) {
      write(now().map((card) => (card.id === id ? { ...card, ...changes } : card)))
    },
    remove(id: string) {
      write(now().filter((card) => card.id !== id))
    },
  }
}
