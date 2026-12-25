import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { today } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { pageSize } from '@/shared/list/use-rows'
import { messages } from '@/shared/messages'
import { listCards } from './card-requests'
import { SewingCardRow } from './card-row'

const texts = messages.scan
const noFilters = { dates: [], statuses: [], workers: [], workshops: [] }

export function HandedInToday() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const day = today()

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-2xl">{texts.today}</h2>
      <RecordRows
        label={texts.today}
        empty={texts.nothingToday}
        queryKey={['sewing_cards', 'cards', brand.id, 'handed-in', day]}
        loadPage={(after_id) =>
          listCards(
            client,
            brand.id,
            {
              search: '',
              sort: 'last_handed_in',
              chosen: noFilters,
              after_id,
              page_size: pageSize,
            },
            { handed_in_from: day },
          )
        }
      >
        {(card) => <SewingCardRow card={card} />}
      </RecordRows>
    </section>
  )
}
