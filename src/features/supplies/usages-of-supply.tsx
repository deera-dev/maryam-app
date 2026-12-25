import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { pageSize } from '@/shared/list/use-rows'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { formatSupply } from '@/shared/supplies/supply-names'
import { listSupplyUsages } from '@/shared/supplies/usage-queries'

const texts = messages.supplyUsage

export function UsagesOfSupply({ supplyId }: { supplyId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <RecordRows
      label={texts.listTitle}
      empty={texts.neverUsed}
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
      {({ product_model_id, model_code, quantity, unit, used_on }) => (
        <Link
          to="/products/$modelId"
          params={{ modelId: product_model_id }}
          className={rowClasses}
        >
          <RecordRow
            name={model_code}
            detail={`${formatSupply(quantity, unit)} · ${formatDay(used_on)}`}
          />
        </Link>
      )}
    </RecordRows>
  )
}
