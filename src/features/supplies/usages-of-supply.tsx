import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { pageSize } from '@/shared/list/use-rows'
import { messages } from '@/shared/messages'
import { listSupplyUsages } from '@/shared/supplies/usage-queries'
import { UsageRow } from './usage-row'
import { usageTable } from './usage-table'

const texts = messages.supplyUsage
const tableOfSupply = {
  ...usageTable,
  columns: usageTable.columns.filter(({ id }) => id !== 'supply'),
}

export function UsagesOfSupply({ supplyId }: { supplyId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RecordRows
      label={texts.listTitle}
      empty={texts.neverUsed}
      table={tableOfSupply}
      queryKey={['supplies', 'usages', brand.id, 'of-supply', supplyId]}
      loadPage={(after_id) =>
        listSupplyUsages(
          client,
          brand.id,
          { only_supply_id: supplyId },
          { after_id, page_size: pageSize },
        )
      }
    >
      {(usage) => <UsageRow usage={usage} />}
    </RecordRows>
  )
}
