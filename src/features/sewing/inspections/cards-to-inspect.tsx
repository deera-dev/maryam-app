import { useClient } from '@/lib/supabase'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatNumber } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { Button } from '@/shared/ui/button'
import { StatusBadge } from '@/shared/ui/status-badge'
import { describeMaker } from '../maker-field'
import { type CardToInspect, listCardsToInspect } from './inspection-requests'

const texts = messages.inspection
const filters = [
  {
    id: 'progresses' as const,
    label: texts.progress,
    options: toOptions(texts.progresses),
  },
  {
    id: 'dates' as const,
    label: messages.sewingCard.handedInOn,
    options: [],
    isDates: true,
  },
]

type CardsToInspectProps = {
  isListed: (id: string) => boolean
  onAdd: (cards: CardToInspect[]) => void
  onAddAll: () => void
}

export function CardsToInspect({ isListed, onAdd, onAddAll }: CardsToInspectProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{texts.queue}</h2>
      <RecordRows
        label={texts.queue}
        searchLabel={messages.sewingCard.search}
        sorts={texts.sorts}
        filters={filters}
        empty={texts.emptyQueue}
        queryKey={['sewing_cards', 'to-inspect', brand.id]}
        loadPage={(page) => listCardsToInspect(client, brand.id, page)}
        action={(cards) => {
          const missing = cards.filter(({ id }) => !isListed(id))
          return missing.length > 0 ? (
            <Button
              variant="outline"
              className="self-start"
              onClick={() => {
                onAdd(missing)
                onAddAll()
              }}
            >
              {texts.inspectAll.replace('{amount}', formatNumber(missing.length))}
            </Button>
          ) : null
        }}
      >
        {(card) => (
          <button
            type="button"
            className={cn(rowClasses, 'w-[calc(100%+2rem)] text-left')}
            disabled={isListed(card.id)}
            onClick={() => onAdd([card])}
          >
            <RecordRow
              name={`${card.model_code} · ${card.size_name}`}
              detail={[
                card.number,
                describeMaker(card.maker_code, card.maker_name),
                formatDay(card.handed_in_on),
                card.is_in_repair ? texts.inRepair : null,
              ]
                .filter(Boolean)
                .join(' · ')}
              isLink={false}
              {...(isListed(card.id)
                ? { badge: <StatusBadge status="inProgress" label={texts.listed} /> }
                : { amount: { value: formatNumber(card.remaining), unit: 'pcs' } })}
            />
          </button>
        )}
      </RecordRows>
    </section>
  )
}
