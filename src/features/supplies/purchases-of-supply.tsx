import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { messages } from '@/shared/messages'
import { usePurchaseFilters } from '@/shared/purchases/purchase-filters'
import { listSupplyPurchases } from './buy-requests'
import { PurchaseRow } from './purchase-row'
import { purchaseTable } from './purchase-table'

export function PurchasesOfSupply({ supplyId }: { supplyId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { dates, payments, prices, suppliers, statuses } = usePurchaseFilters()

  return (
    <RecordRows
      label={messages.supplyPurchase.title}
      searchLabel={messages.supplyPurchase.searchOfSupply}
      sorts={messages.purchase.sorts}
      filters={[dates, payments, prices, suppliers, statuses]}
      empty={messages.supplyPurchase.empty}
      table={purchaseTable}
      queryKey={['purchases', 'supplies', brand.id, 'of-supply', supplyId]}
      loadPage={(page) =>
        listSupplyPurchases(client, brand.id, page, { only_supply_id: supplyId })
      }
    >
      {(purchase) => <PurchaseRow purchase={purchase} />}
    </RecordRows>
  )
}
