import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { pageSize } from '@/shared/list/use-rows'
import { messages } from '@/shared/messages'
import { listPurchasesOfSupply } from './buy-requests'
import { PurchaseRow } from './purchase-row'
import { purchaseTable } from './purchase-table'

export function PurchasesOfSupply({ supplyId }: { supplyId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RecordRows
      label={messages.supplyPurchase.title}
      empty={messages.supplyPurchase.empty}
      table={purchaseTable}
      queryKey={['purchases', 'supplies', brand.id, 'of-supply', supplyId]}
      loadPage={(after_id) =>
        listPurchasesOfSupply(client, brand.id, supplyId, {
          after_id,
          page_size: pageSize,
        })
      }
    >
      {(purchase) => <PurchaseRow purchase={purchase} />}
    </RecordRows>
  )
}
