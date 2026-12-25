import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { fabricReaders } from '@/shared/fabrics/fabric-names'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { LotRow } from './lot-row'
import { lotTable } from './lot-table'
import { listFabricLots } from './receive-requests'
import { useLotFilters } from './use-lot-filters'

const texts = messages.fabricLot

export function FabricLotsPage() {
  return (
    <RoleOnly title={texts.title} roles={fabricReaders}>
      <LotList />
    </RoleOnly>
  )
}

function LotList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useLotFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="fabric-lots"
      icon="crate"
      title={texts.title}
      searchLabel={texts.search}
      sorts={messages.purchase.sorts}
      filters={filters}
      queryKey={['purchases', 'lots', brand.id]}
      loadPage={(page) => listFabricLots(client, brand.id, page)}
      empty={texts.empty}
      table={lotTable}
    >
      {(lot) => <LotRow lot={lot} />}
    </ListScreen>
  )
}
