import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { describeError } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { isCardCode, readCardPlace } from '../card-number'
import { signal } from '../scan-signal'
import { type FoundCard, findCards } from './hand-in-requests'
import { type HandInMode, listCard } from './listed-cards'
import type { CardList } from './use-card-list'

const texts = messages.handIns

export type Notice = { text: string; cardId?: string }

type FinderOptions = { list: CardList; mode: HandInMode; isSaving: () => boolean }

function describeClosed({ number, status, is_open }: FoundCard) {
  if (status === 'voided') return texts.voided.replace('{number}', number)
  if (is_open) return `${number}: ${texts.onlyInspected}`
  return texts.finished.replace('{number}', number)
}

export function useCardFinder({ list, mode, isSaving }: FinderOptions) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [last, setLast] = useState<string | null>(null)
  const [matches, setMatches] = useState<FoundCard[]>([])
  const looking = useMutation({
    networkMode: 'always',
    mutationFn: (numberEnd: string) => findCards(client, brand.id, numberEnd),
  })

  function refuse(refused: Notice): string {
    signal('blocked')
    setLast(null)
    setNotice(refused)
    return refused.text
  }

  function add(card: FoundCard): string | null {
    setMatches([])
    if (isSaving()) {
      signal('blocked')
      toast(texts.tooLate.replace('{number}', card.number), { id: 'card-refused' })
      return null
    }
    if (list.has(card.id)) {
      return refuse({ text: texts.listed.replace('{number}', card.number) })
    }
    if (!list.add([listCard(card, card.is_handed_in)])) {
      return refuse({ text: texts.full })
    }
    signal('found')
    setNotice(null)
    setLast(`${card.model_code} · ${card.size_name}, ${card.number}`)
    return null
  }

  async function find(numberEnd: string) {
    setMatches([])
    let found: FoundCard[]
    try {
      found = await looking.mutateAsync(numberEnd)
    } catch (error) {
      return refuse({ text: `${numberEnd}: ${describeError(error)}` })
    }
    const open = found.filter(
      (card) => card.is_open && (mode === 'inspect' || !card.is_handed_in),
    )
    const [card, ...others] = open.length > 0 ? open : found
    if (!card) return refuse({ text: texts.notFound.replace('{number}', numberEnd) })
    if (open.length === 1) return add(card)
    if (open.length > 1) {
      setNotice(null)
      setMatches(open)
      return null
    }
    return others.length === 0
      ? refuse({ text: describeClosed(card), cardId: card.id })
      : refuse({ text: texts.noneOpen.replace('{number}', numberEnd) })
  }

  async function read(text: string) {
    const place = isCardCode(text) ? readCardPlace(text) : null
    const refused = place ? await find(place) : refuse({ text: messages.scan.notCard })
    if (refused) toast(refused, { id: 'card-refused' })
  }

  return { notice, last, matches, add, find, read }
}
