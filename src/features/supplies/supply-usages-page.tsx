import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { listSupplyUsages, usageFilters } from '@/shared/supplies/usage-queries'
import { UsageRow } from './usage-row'
import { usageTable } from './usage-table'

const texts = messages.supplyUsage

export function SupplyUsagesPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RoleOnly title={texts.listTitle} roles={['finance']}>
      <ListScreen
        key={brand.id}
        screen="supply-usages"
        icon="spool"
        title={texts.listTitle}
        searchLabel={texts.search}
        sorts={texts.sorts}
        filters={usageFilters}
        queryKey={['supplies', 'usages', brand.id]}
        loadPage={(page) => listSupplyUsages(client, brand.id, page)}
        empty={texts.nothingUsed}
        table={usageTable}
      >
        {(usage) => <UsageRow usage={usage} namesSupply />}
      </ListScreen>
    </RoleOnly>
  )
}
