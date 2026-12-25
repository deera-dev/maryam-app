import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { listCards } from './card-requests'
import { SewingCardRow } from './card-row'
import { cardTable } from './card-table'
import { listMakerChoices } from './maker-choices'
import { sewingReaders } from './sewing-roles'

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
  const makers = useQuery({
    queryKey: ['workers', brand.id, 'choices'],
    queryFn: () => listMakerChoices(client, brand.id),
  })

  return (
    <ListScreen
      key={brand.id}
      screen="sewing-cards"
      icon="clipboard"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        {
          id: 'statuses',
          label: messages.settings.statusLabel,
          options: toOptions(texts.statuses),
        },
        { id: 'dates', label: texts.takenOn, options: [], isDates: true },
        {
          id: 'workers',
          label: messages.worker.kinds.sewing,
          options: makers.data?.workers ?? [],
        },
        {
          id: 'workshops',
          label: messages.workshop.title,
          options: makers.data?.workshops ?? [],
        },
      ]}
      queryKey={['sewing_cards', 'cards', brand.id]}
      loadPage={(page) => listCards(client, brand.id, page)}
      empty={texts.empty}
      table={cardTable}
    >
      {(card) => <SewingCardRow card={card} />}
    </ListScreen>
  )
}
