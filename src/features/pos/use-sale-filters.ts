import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { listSaleStaff } from './sale-requests'
import { useReadStores } from './use-stores'

export function useSaleFilters() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const stores = useReadStores()
  const staff = useQuery({
    queryKey: ['sales', 'staff', brand.id],
    queryFn: () => listSaleStaff(client, brand.id),
  })
  const toChoices = (rows: { id: string; name: string }[] = []) =>
    rows.map(({ id, name }) => ({ value: id, label: name }))
  return [
    {
      id: 'dates' as const,
      label: messages.stockMovement.date,
      options: [],
      isDates: true,
    },
    {
      id: 'stores' as const,
      label: messages.sale.store,
      options: toChoices(stores.data),
    },
    { id: 'staff' as const, label: messages.sale.seller, options: toChoices(staff.data) },
  ]
}
