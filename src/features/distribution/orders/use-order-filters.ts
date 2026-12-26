import { useRegions } from '@/shared/customers/use-regions'
import { toOptions } from '@/shared/list/to-options'
import type { ListFilter } from '@/shared/list/use-list-choices'
import { messages } from '@/shared/messages'
import type { OrderFilter } from './order-requests'

const texts = messages.order

export function useOrderFilters(): ListFilter<OrderFilter>[] {
  const regions = useRegions()
  return [
    {
      id: 'statuses',
      label: messages.settings.statusLabel,
      options: toOptions(texts.statuses),
    },
    { id: 'payments', label: texts.payment, options: toOptions(texts.payments) },
    { id: 'kinds', label: texts.kind, options: toOptions(texts.kinds) },
    { id: 'regions', label: messages.reseller.region, options: regions },
    { id: 'dates', label: texts.date, options: [], isDates: true },
  ]
}
