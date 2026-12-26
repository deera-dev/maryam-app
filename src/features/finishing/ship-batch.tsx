import { Link } from '@tanstack/react-router'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { useStockLocations } from '@/shared/stock/use-stock-locations'
import { Button } from '@/shared/ui/button'
import type { Batch } from './batch-requests'

export function ShipBatch({ batch }: { batch: Batch }) {
  const { brand } = useCurrentStaff()
  const locations = useStockLocations()
  const isInWarehouse = locations.data?.some(
    ({ name, kind, archived_at }) =>
      name === batch.location_name && kind !== 'store' && !archived_at,
  )
  const hasGoods = batch.items.some(({ received }) => (received ?? 0) > 0)

  if (batch.status !== 'received' || !isInWarehouse || !hasGoods) return null
  if (!holdsRole(brand, ['distribution'])) return null
  return (
    <Button asChild className="self-start">
      <Link to="/deliveries/new" search={{ batch: batch.id }}>
        {messages.finishingBatch.ship}
      </Link>
    </Button>
  )
}
