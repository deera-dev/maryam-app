import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { MoreRows } from '@/shared/list/more-rows'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { pageSize, useRows } from '@/shared/list/use-rows'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { LotRow } from './lot-row'
import { type FabricLot, listLotsOfFabric } from './receive-requests'

export function LotsOfFabric({ fabricId }: { fabricId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const lots = useRows<FabricLot>({
    queryKey: ['purchases', 'lots', brand.id, 'of-fabric', fabricId],
    loadPage: (after_id) =>
      listLotsOfFabric(client, brand.id, fabricId, { after_id, page_size: pageSize }),
  })

  if (lots.rows === undefined) {
    return lots.isError ? (
      <RetryMessage error={lots.error} onRetry={() => lots.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  if (lots.rows.length === 0) return <p className="py-4">{messages.fabricLot.empty}</p>
  return (
    <>
      <ul aria-label={messages.fabricLot.title} className="border-t">
        {lots.rows.map((lot) => (
          <li key={lot.id} className="border-b">
            <LotRow lot={lot} />
          </li>
        ))}
      </ul>
      <MoreRows {...lots} />
    </>
  )
}
