import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { searchSupplyUsages } from '@/shared/supplies/usage-queries'
import { UsageRow } from './usage-row'
import { usageTable } from './usage-table'

const texts = messages.supplyUsage
const dateFilter = {
  id: 'dates' as const,
  label: texts.date,
  options: [],
  isDates: true,
}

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
        filters={[dateFilter]}
        queryKey={['supplies', 'usages', brand.id]}
        loadPage={(page) => searchSupplyUsages(client, brand.id, page)}
        empty={texts.nothingUsed}
        table={usageTable}
      >
        {(usage) => <UsageRow usage={usage} namesSupply />}
      </ListScreen>
    </RoleOnly>
  )
}
