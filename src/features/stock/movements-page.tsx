import type { Database } from '@/lib/database.types'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { inUse } from '@/shared/records/use-choices'
import { listStockMovements } from '@/shared/stock/movement-queries'
import { MovementRow } from '@/shared/stock/movement-row'
import { stockReaders } from '@/shared/stock/stock-roles'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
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
  const locations = useStockLocations()

  return (
    <ListScreen
      key={brand.id}
      screen="stock-movements"
      icon="box"
      title={texts.title}
      back={<BackLink to="/products">{messages.product.title}</BackLink>}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[
        { id: 'dates', label: texts.date, options: [], isDates: true },
        {
          id: 'locations',
          label: messages.location.title,
          options: inUse(locations.data),
        },
        { id: 'sources', label: texts.source, options: toOptions(texts.sources) },
      ]}
      queryKey={['stock', 'movements', brand.id]}
      loadPage={({ search, after_id, page_size, chosen }) => {
        const [from, until] = chosen.dates
        return listStockMovements(client, brand.id, {
          search,
          after_id,
          page_size,
          only_location_ids: chosen.locations,
          only_sources: chosen.sources as Database['public']['Enums']['stock_source'][],
          ...(from ? { moved_from: from } : {}),
          ...(until ? { moved_until: until } : {}),
        })
      }}
      empty={texts.empty}
      table={movementTable}
    >
      {(movement) => <MovementRow movement={movement} />}
    </ListScreen>
  )
}
