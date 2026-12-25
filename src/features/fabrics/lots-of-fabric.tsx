import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { pageSize } from '@/shared/list/use-rows'
import { messages } from '@/shared/messages'
import { LotRow } from './lot-row'
import { lotTable } from './lot-table'
import { listLotsOfFabric } from './receive-requests'

export function LotsOfFabric({ fabricId }: { fabricId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RecordRows
      label={messages.fabricLot.title}
      empty={messages.fabricLot.empty}
      table={lotTable}
      queryKey={['purchases', 'lots', brand.id, 'of-fabric', fabricId]}
      loadPage={(after_id) =>
        listLotsOfFabric(client, brand.id, fabricId, { after_id, page_size: pageSize })
      }
    >
      {(lot) => <LotRow lot={lot} />}
    </RecordRows>
  )
}
