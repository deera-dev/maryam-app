import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { usePurchaseFilters } from '@/shared/purchases/purchase-filters'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { listSupplyPurchases } from './buy-requests'
import { PurchaseRow } from './purchase-row'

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
      title={texts.title}
      searchLabel={texts.search}
      sorts={messages.purchase.sorts}
      filters={[filters.dates, filters.payments, filters.suppliers, filters.statuses]}
      queryKey={['purchases', 'supplies', brand.id]}
      loadPage={(page) => listSupplyPurchases(client, brand.id, page)}
      empty={<p className="py-4">{texts.empty}</p>}
      action={
        managesBrand(brand) ? (
          <Button asChild className="self-start">
            <Link to="/supplies/buy">
              <Plus aria-hidden className="size-5" />
              {messages.buySupply.title}
            </Link>
          </Button>
        ) : null
      }
    >
      {(purchase) => <PurchaseRow purchase={purchase} />}
    </ListScreen>
  )
}
