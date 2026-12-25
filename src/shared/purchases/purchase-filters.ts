import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'

const texts = messages.purchase

export function usePurchaseFilters() {
  const suppliers = useChoices('suppliers')
  return {
    dates: { id: 'dates' as const, label: texts.date, options: [], isDates: true },
    payments: {
      id: 'payments' as const,
      label: texts.payment,
      options: toOptions(texts.payments),
    },
    suppliers: {
      id: 'suppliers' as const,
      label: texts.supplier,
      options: inUse(suppliers.data),
    },
    statuses: {
      id: 'statuses' as const,
      label: texts.statusLabel,
      options: toOptions(texts.status),
    },
  }
}
