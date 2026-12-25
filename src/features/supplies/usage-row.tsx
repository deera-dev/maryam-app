import { Link } from '@tanstack/react-router'
import { formatDay } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { formatSupply } from '@/shared/supplies/supply-names'
import type { SupplyUsage } from '@/shared/supplies/usage-queries'

type UsageRowProps = { usage: SupplyUsage; namesSupply?: boolean }

export function UsageRow({ usage, namesSupply = false }: UsageRowProps) {
  return (
    <Link
      to="/products/$modelId"
      params={{ modelId: usage.product_model_id }}
      className={rowClasses}
    >
      <RecordRow
        name={usage.model_code}
        detail={joinFacts([
          namesSupply && usage.supply_name,
          formatSupply(usage.quantity, usage.unit),
          formatDay(usage.used_on),
        ])}
      />
    </Link>
  )
}
