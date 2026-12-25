import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { usePurchaseFilters } from '@/shared/purchases/purchase-filters'
import { RoleOnly } from '@/shared/records/role-only'
import { listSupplyPurchases } from './buy-requests'
import { PurchaseRow } from './purchase-row'
import { purchaseTable } from './purchase-table'
import { BuySupplyLink, SupplyTabs } from './supply-tabs'

const texts = messages.supplyPurchase

export function SupplyPurchasesPage() {
  return (
    <RoleOnly title={texts.title} roles={['finance']}>
      <PurchaseList />
    </RoleOnly>
  )
}

function PurchaseList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = usePurchaseFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="supply-purchases"
      icon="receipt"
      title={messages.supply.title}
      label={texts.title}
      searchLabel={texts.search}
      sorts={messages.purchase.sorts}
      filters={[filters.dates, filters.payments, filters.suppliers, filters.statuses]}
      queryKey={['purchases', 'supplies', brand.id]}
      loadPage={(page) => listSupplyPurchases(client, brand.id, page)}
      empty={texts.empty}
      table={purchaseTable}
      top={<SupplyTabs />}
      action={managesBrand(brand) ? <BuySupplyLink /> : null}
    >
      {(purchase) => <PurchaseRow purchase={purchase} />}
    </ListScreen>
  )
}
