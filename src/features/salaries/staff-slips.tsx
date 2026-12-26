import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatRupiah } from '@/shared/format'
import { joinFacts } from '@/shared/list/list-table'
import { RecordRows } from '@/shared/list/record-rows'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { StatusBadge } from '@/shared/ui/status-badge'
import { listSlips } from './pay-requests'
import { formatMonth } from './salary-month'

const texts = messages.salary

const filters = [
  {
    id: 'statuses' as const,
    label: messages.settings.statusLabel,
    options: toOptions(messages.transactionStatus),
  },
]

export function StaffSlips({ staffId }: { staffId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return (
    <div className="max-w-xl">
      <RecordRows
        label={texts.slips}
        searchLabel={texts.searchSlips}
        sorts={messages.cashAdvance.bookSorts}
        filters={filters}
        empty={texts.noSlips}
        queryKey={['salaries', 'slips', brand.id, staffId]}
        loadPage={(page) => listSlips(client, brand.id, staffId, page)}
      >
        {(slip) => (
          <Link
            to="/salaries/slips/$slipId"
            params={{ slipId: slip.id }}
            className={rowClasses}
          >
            <RecordRow
              name={formatMonth(slip.month)}
              detail={joinFacts([slip.document_number, formatDay(slip.paid_on)])}
              badge={slip.voided_at ? <StatusBadge status="voided" /> : null}
              amount={{ value: formatRupiah(slip.amount), unit: texts.received }}
            />
          </Link>
        )}
      </RecordRows>
    </div>
  )
}
