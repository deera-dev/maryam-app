import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { cardFileRows } from './card-file'
import { listCards } from './card-requests'
import { SewingCardRow } from './card-row'
import { cardTable } from './card-table'
import { sewingReaders } from './sewing-roles'
import { useCardFilters } from './use-card-filters'

const texts = messages.sewingCard

export function CardsPage() {
  return (
    <RoleOnly title={texts.title} roles={sewingReaders}>
      <CardList />
    </RoleOnly>
  )
}

function CardList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { statuses, rejects, sizes, dates, workers, workshops } = useCardFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="sewing-cards"
      icon="clipboard"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[statuses, rejects, sizes, dates, workers, workshops]}
      queryKey={['sewing_cards', 'cards', brand.id]}
      loadPage={(page) => listCards(client, brand.id, page)}
      empty={texts.empty}
      table={cardTable}
      file={{ name: 'kartu-jahit', toRows: cardFileRows }}
    >
      {(card) => <SewingCardRow card={card} />}
    </ListScreen>
  )
}
