import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { inUse } from '@/shared/records/use-choices'
import { useStockLocations } from './use-stock-locations'

const texts = messages.stockMovement

export function useMovementFilters() {
  const locations = useStockLocations()
  return [
    { id: 'dates' as const, label: texts.date, options: [], isDates: true },
    {
      id: 'locations' as const,
      label: messages.location.title,
      options: inUse(locations.data),
    },
    { id: 'sources' as const, label: texts.source, options: toOptions(texts.sources) },
  ]
}
