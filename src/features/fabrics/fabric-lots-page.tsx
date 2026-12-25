import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { inUse, useChoices } from '@/shared/records/use-choices'
import { Button } from '@/shared/ui/button'
import { fabricEditors, fabricReaders } from './fabric-names'
import { LotRow } from './lot-row'
import { listFabricLots } from './receive-requests'

const texts = messages.fabricLot
const purchase = messages.purchase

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
  const suppliers = useChoices('suppliers')

  return (
    <ListScreen
      key={brand.id}
      screen="fabric-lots"
      title={texts.title}
      searchLabel={texts.search}
      sorts={purchase.sorts}
      filters={[
        { id: 'dates', label: purchase.date, options: [], isDates: true },
        {
          id: 'payments',
          label: purchase.payment,
          options: toOptions(purchase.payments),
        },
        {
          id: 'stock',
          label: messages.fabric.stock,
          options: toOptions(messages.fabric.stockLevels),
        },
        { id: 'suppliers', label: purchase.supplier, options: inUse(suppliers.data) },
        {
          id: 'statuses',
          label: purchase.statusLabel,
          options: toOptions(purchase.status),
        },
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
