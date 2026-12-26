import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { fabricEditors, fabricReaders } from '@/shared/fabrics/fabric-names'
import { formatDay, formatRupiah } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { joinFacts } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { usePurchaseFilters } from '@/shared/purchases/purchase-filters'
import { rowClasses } from '@/shared/records/record-row'
import { RoleOnly } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { OpeningBadge, openingTable } from './opening-table'
import { listOpenings, type Opening } from './purchase-requests'

const texts = messages.openingMaterial
const kinds = {
  fabric: {
    title: texts.fabricTitle,
    empty: texts.emptyFabric,
    add: texts.addFabric,
    to: '/fabrics/openings/new',
    editors: fabricEditors,
  },
  supply: {
    title: texts.supplyTitle,
    empty: texts.emptySupply,
    add: texts.addSupply,
    to: '/supplies/openings/new',
    editors: [],
  },
} as const

export function FabricOpeningsPage() {
  return (
    <RoleOnly title={texts.fabricTitle} roles={fabricReaders}>
      <OpeningList kind="fabric" />
    </RoleOnly>
  )
}

export function SupplyOpeningsPage() {
  return (
    <RoleOnly title={texts.supplyTitle} roles={['finance']}>
      <OpeningList kind="supply" />
    </RoleOnly>
  )
}

function OpeningList({ kind }: { kind: keyof typeof kinds }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { dates, prices, statuses } = usePurchaseFilters()
  const { title, empty, add, to, editors } = kinds[kind]

  return (
    <ListScreen
      key={`${brand.id}-${kind}`}
      screen={`${kind}-openings`}
      icon={kind === 'fabric' ? 'crate' : 'spool'}
      title={title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={[{ ...dates, label: texts.day }, prices, statuses]}
      queryKey={['purchases', 'openings', brand.id, kind]}
      loadPage={(page) => listOpenings(client, brand.id, kind, page)}
      empty={empty}
      table={openingTable}
      action={
        holdsRole(brand, [...editors]) ? (
          <Button asChild className="sm:self-start">
            <Link to={to}>
              <Plus aria-hidden className="size-5" />
              {add}
            </Link>
          </Button>
        ) : null
      }
    >
      {(opening) => <OpeningRow opening={opening} />}
    </ListScreen>
  )
}

function OpeningRow({ opening }: { opening: Opening }) {
  return (
    <Link
      to="/purchases/$purchaseId"
      params={{ purchaseId: opening.id }}
      className={rowClasses}
    >
      <span className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <span className="break-words font-bold text-lg">{opening.names}</span>
        <span className="break-words text-muted-foreground">
          {joinFacts([
            opening.document_number,
            formatDay(opening.counted_on),
            texts.countLines.replace('{amount}', String(opening.lines)),
            opening.total_price !== null && formatRupiah(opening.total_price),
          ])}
        </span>
        <OpeningBadge opening={opening} />
      </span>
    </Link>
  )
}
