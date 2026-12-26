import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { handlesSalaryOf, useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import { AdvanceMovementRow } from './advance-movement-row'
import { listMovements } from './advance-requests'

const texts = messages.cashAdvance
const filters = [
  { id: 'kinds' as const, label: texts.kind, options: toOptions(texts.kinds) },
  { id: 'dates' as const, label: texts.day, options: [], isDates: true },
]

type AdvanceBookProps = { staffId: string; balance: number }

export function AdvanceBook({ staffId, balance }: AdvanceBookProps) {
  const client = useClient()
  const current = useCurrentStaff()
  const { brand } = current
  const isHandled = handlesSalaryOf(current, staffId)
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <TotalPanel label={texts.left} total={formatRupiah(balance)} />
      {isHandled ? (
        <Button asChild variant="outline" className="self-start">
          <Link
            to="/staff-advances/new"
            search={{ staff: staffId }}
            state={{ comesBack: true }}
          >
            {messages.staffAdvance.add}
          </Link>
        </Button>
      ) : null}
      <RecordRows
        label={texts.book}
        searchLabel={texts.searchBook}
        sorts={texts.bookSorts}
        filters={filters}
        empty={texts.emptyBook}
        queryKey={['salaries', 'book', brand.id, staffId]}
        loadPage={(page) => listMovements(client, brand.id, staffId, page)}
      >
        {(movement) => <AdvanceMovementRow movement={movement} isHandled={isHandled} />}
      </RecordRows>
    </div>
  )
}
