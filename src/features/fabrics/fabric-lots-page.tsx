import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { fabricEditors, fabricReaders } from '@/shared/fabrics/fabric-names'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { usePurchaseFilters } from '@/shared/purchases/purchase-filters'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { LotRow } from './lot-row'
import { listFabricLots } from './receive-requests'

const texts = messages.fabricLot

export function FabricLotsPage() {
  return (
    <RoleOnly title={texts.title} roles={fabricReaders}>
      <LotList />
    </RoleOnly>
  )
}

function LotList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const filters = usePurchaseFilters()

  return (
    <ListScreen
      key={brand.id}
      screen="fabric-lots"
      title={texts.title}
      searchLabel={texts.search}
      sorts={messages.purchase.sorts}
      filters={[
        filters.dates,
        filters.payments,
        {
          id: 'stock',
          label: messages.fabric.stock,
          options: toOptions(messages.fabric.stockLevels),
        },
        filters.suppliers,
        filters.statuses,
      ]}
      queryKey={['purchases', 'lots', brand.id]}
      loadPage={(page) => listFabricLots(client, brand.id, page)}
      empty={<p className="py-4">{texts.empty}</p>}
      action={
        holdsRole(brand, fabricEditors) ? (
          <Button asChild className="self-start">
            <Link to="/fabrics/receive">
              <Plus aria-hidden className="size-5" />
              {messages.receiveFabric.title}
            </Link>
          </Button>
        ) : null
      }
    >
      {(lot) => <LotRow lot={lot} />}
    </ListScreen>
  )
}
