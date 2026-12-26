import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { listStockMovements } from '@/shared/stock/movement-queries'
import { MovementRow } from '@/shared/stock/movement-row'
import { stockReaders } from '@/shared/stock/stock-roles'
import { useMovementFilters } from '@/shared/stock/use-movement-filters'
import { movementTable } from './movement-table'

const texts = messages.stockMovement

export function MovementsPage() {
  return (
    <RoleOnly title={texts.title} roles={stockReaders}>
      <MovementList />
    </RoleOnly>
  )
}

function MovementList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useMovementFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="stock-movements"
      icon="box"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['stock', 'movements', brand.id]}
      loadPage={(page) => listStockMovements(client, brand.id, page)}
      empty={texts.empty}
      table={movementTable(brand)}
    >
      {(movement) => <MovementRow movement={movement} />}
    </ListScreen>
  )
}
