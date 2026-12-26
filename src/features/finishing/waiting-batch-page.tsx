import { useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { OpenOnlyOne } from '@/shared/records/open-only-one'
import { findAwaitingPlaces } from '@/shared/stock/receiving-places'
import { listBatches } from './batch-requests'

export function WaitingBatchPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  async function findWaiting() {
    const places = await findAwaitingPlaces(client, queryClient, brand)
    if (places.length === 0) return []
    const rows = await listBatches(client, brand.id, {
      search: '',
      sort: 'newest',
      chosen: { dates: [], locations: places, statuses: ['sent'] },
      after_id: undefined,
      page_size: 2,
    })
    return rows.map(({ id }) => id)
  }

  return (
    <OpenOnlyOne
      queryKey={['finishing', 'waiting', brand.id]}
      findIds={findWaiting}
      one={(batchId) => ({
        to: '/finishing/batches/$batchId/receive',
        params: { batchId },
      })}
      all={{ to: '/finishing/batches', search: { status: 'sent' } }}
    />
  )
}
