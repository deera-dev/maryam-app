import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { usePurchaseFilters } from '@/shared/purchases/purchase-filters'

export function useLotFilters() {
  const { dates, payments, prices, suppliers, statuses } = usePurchaseFilters()
  const stock = {
    id: 'stock' as const,
    label: messages.fabric.stock,
    options: toOptions(messages.fabric.stockLevels),
  }
  return [dates, payments, prices, stock, suppliers, statuses]
}
