import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { messages } from '@/shared/messages'
import { LotRow } from './lot-row'
import { lotTable } from './lot-table'
import { listFabricLots } from './receive-requests'
import { useLotFilters } from './use-lot-filters'

export function LotsOfFabric({ fabricId }: { fabricId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = useLotFilters()

  return (
    <RecordRows
      label={messages.fabricLot.title}
      searchLabel={messages.fabricLot.searchOfFabric}
      sorts={messages.purchase.sorts}
      filters={filters}
      empty={messages.fabricLot.empty}
      table={lotTable}
      queryKey={['purchases', 'lots', brand.id, 'of-fabric', fabricId]}
      loadPage={(page) =>
        listFabricLots(client, brand.id, page, { only_fabric_id: fabricId })
      }
    >
      {(lot) => <LotRow lot={lot} />}
    </RecordRows>
  )
}
