import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatRupiah } from '@/shared/format'
import { RecordRows } from '@/shared/list/record-rows'
import { toOptions } from '@/shared/list/to-options'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { TotalPanel } from '@/shared/ui/total-panel'
import { getAdvance, listMovements } from './advance-requests'
import { advanceReaders, advanceStaff } from './advance-roles'
import { MovementRow } from './movement-row'

const texts = messages.cashAdvance
const filters = [
  { id: 'kinds' as const, label: texts.kind, options: toOptions(texts.kinds) },
  { id: 'dates' as const, label: texts.day, options: [], isDates: true },
]

export function AdvanceBookPage() {
  return (
    <RoleOnly title={texts.title} roles={advanceReaders}>
      <AdvanceBook />
    </RoleOnly>
  )
}

function AdvanceBook() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { workerId = '' } = useParams({ strict: false })
  const advance = useQuery({
    queryKey: ['cash_advances', 'balance', brand.id, workerId],
    queryFn: () => getAdvance(client, brand.id, workerId),
  })
  const back = <BackLink to="/cash-advances">{texts.title}</BackLink>

  if (advance.data === undefined) {
    return advance.isError ? (
      <RetryPage error={advance.error} onRetry={() => advance.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (advance.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  const { worker_code, worker_name, balance } = advance.data
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={`${worker_code} · ${worker_name}`} isRecord back={back} />
      <div className="flex max-w-xl flex-col gap-4">
        <TotalPanel label={texts.left} total={formatRupiah(balance)} />
        <div className="flex flex-wrap gap-3">
          {holdsRole(brand, advanceStaff) ? (
            <Button asChild variant="outline">
              <Link
                to="/cash-advances/new"
                search={{ worker: workerId }}
                state={{ comesBack: true }}
              >
                {texts.add}
              </Link>
            </Button>
          ) : null}
          <Button asChild variant="outline">
            <Link to="/print/worker-books" search={{ worker: workerId }}>
              {texts.printBook}
            </Link>
          </Button>
        </div>
        <RecordRows
          label={texts.book}
          searchLabel={texts.searchBook}
          sorts={texts.bookSorts}
          filters={filters}
          empty={texts.emptyBook}
          queryKey={['cash_advances', 'book', brand.id, workerId]}
          loadPage={(page) => listMovements(client, brand.id, workerId, page)}
        >
          {(movement) => <MovementRow movement={movement} />}
        </RecordRows>
      </div>
    </section>
  )
}
