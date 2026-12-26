import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { MovedCards } from './moved-cards'
import { PayLineRow } from './pay-line-row'
import { payLineTable } from './pay-line-table'
import { readPayday } from './payday'
import { listPayroll, type PayStatus } from './payroll-requests'
import { payrollReaders } from './payroll-roles'
import { PayrollSummary } from './payroll-summary'
import { UnpricedCuts } from './unpriced-cuts'
import { WeekBar } from './week-bar'

const texts = messages.payroll

const statusFilter = {
  id: 'statuses' as const,
  label: messages.settings.statusLabel,
  options: toOptions(texts.statuses),
}

export function PayrollPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const params: { payday?: string } = useParams({ strict: false })
  const payday = readPayday(params.payday)

  return (
    <RoleOnly title={texts.title} roles={payrollReaders}>
      <ListScreen
        key={brand.id}
        screen="payroll"
        icon="coins"
        title={texts.title}
        searchLabel={messages.worker.search}
        sorts={texts.sorts}
        filters={[statusFilter]}
        queryKey={['payroll', 'lines', brand.id, payday]}
        loadPage={({ search, sort, chosen, after_id }) =>
          after_id
            ? Promise.resolve([])
            : listPayroll(client, brand.id, payday, {
                search,
                sort,
                statuses: chosen.statuses as PayStatus[],
              })
        }
        empty={texts.empty}
        table={payLineTable(payday)}
        top={
          <>
            <WeekBar payday={payday} />
            <MovedCards payday={payday} />
            <UnpricedCuts payday={payday} />
            <PayrollSummary key={payday} payday={payday} />
          </>
        }
      >
        {(line) => <PayLineRow line={line} payday={payday} />}
      </ListScreen>
    </RoleOnly>
  )
}
