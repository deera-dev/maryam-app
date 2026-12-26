import { useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { OpenOnlyOne } from '@/shared/records/open-only-one'
import { findAwaitingPlaces } from '@/shared/stock/receiving-places'
import { listDeliveries } from './delivery-requests'

export function WaitingDeliveryPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  async function findWaiting() {
    const places = await findAwaitingPlaces(client, queryClient, brand)
    if (places.length === 0) return []
    const rows = await listDeliveries(client, brand.id, {
      search: '',
      sort: 'newest',
      chosen: { dates: [], from: [], to: places, statuses: ['sent'] },
      after_id: undefined,
      page_size: 2,
    })
    return rows.map(({ id }) => id)
  }

  return (
    <OpenOnlyOne
      queryKey={['stock', 'waiting', brand.id]}
      findIds={findWaiting}
      one={(deliveryId) => ({
        to: '/deliveries/$deliveryId/receive',
        params: { deliveryId },
      })}
      all={{ to: '/deliveries', search: { status: 'sent' } }}
    />
  )
}
