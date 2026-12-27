import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { today } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { listCards } from './card-requests'
import { SewingCardRow } from './card-row'
import { cardTable } from './card-table'
import { useCardFilters } from './use-card-filters'

const texts = messages.scan
const { last_handed_in, model, newest, oldest, size } = messages.sewingCard.sorts
const { handed_in, incomplete } = messages.sewingCard.statuses

export function HandedInToday() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const day = today()
  const { statuses, rejects, sizes, dates, workers, workshops } = useCardFilters()

  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{texts.today}</h2>
      <RecordRows
        label={texts.today}
        searchLabel={messages.sewingCard.search}
        sorts={{ last_handed_in, model, newest, oldest, size }}
        filters={[
          { ...statuses, options: toOptions({ handed_in, incomplete }) },
          rejects,
          sizes,
          dates,
          workers,
          workshops,
        ]}
        empty={texts.nothingToday}
        table={cardTable}
        queryKey={['sewing_cards', 'cards', brand.id, 'handed-in', day]}
        loadPage={(page) => listCards(client, brand.id, page, { handed_in_from: day })}
      >
        {(card) => <SewingCardRow card={card} />}
      </RecordRows>
    </section>
  )
}
