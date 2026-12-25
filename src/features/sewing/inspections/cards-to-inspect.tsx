import { useClient } from '@/lib/supabase'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatNumber } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { describeMaker } from '../maker-field'
import { listCardsToInspect } from './inspection-requests'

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

export function CardsToInspect({ onOpen }: { onOpen: (number: string) => void }) {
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
      >
        {(card) => (
          <button
            type="button"
            className={cn(rowClasses, 'w-[calc(100%+2rem)] text-left')}
            onClick={() => onOpen(card.number)}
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
              amount={{ value: formatNumber(card.remaining), unit: 'pcs' }}
            />
          </button>
        )}
      </RecordRows>
    </section>
  )
}
