import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatDayAndTime, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { OpenedDocument } from '@/shared/records/opened-document'
import { RecordStamps } from '@/shared/records/record-stamps'
import { refreshRecords } from '@/shared/records/refresh-records'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { TotalPanel } from '@/shared/ui/total-panel'
import {
  type CashClosing,
  checkClosing,
  getClosing,
  voidClosing,
} from './closing-requests'
import { describeDifference } from './closing-rules'
import { ClosingStatus } from './closing-status'
import { DrawerFacts } from './drawer-facts'
import { saleHistory } from './sale-history'
import { saleReaders } from './sale-roles'

const texts = messages.cashClosing

export function ClosingPage() {
  const client = useClient()
  const { closingId = '' } = useParams({ strict: false })
  return (
    <RoleOnly title={texts.history} roles={saleReaders}>
      <OpenedDocument
        table="cash_closings"
        group="sales"
        tables={saleHistory}
        recordId={closingId}
        load={() => getClosing(client, closingId)}
        back={<BackLink to="/cash-closings">{texts.history}</BackLink>}
        about={({ location_name, account_name, status }) => (
          <>
            <p>{`${location_name} · ${account_name}`}</p>
            <ClosingStatus status={status} />
          </>
        )}
      >
        {(closing) => (
          <>
            <TotalPanel
              label={texts.counted}
              total={formatRupiah(closing.counted_amount)}
            />
            <Difference closing={closing} />
            <DrawerFacts drawer={closing} />
            <RecordStamps record={closing} />
            {closing.can_void ? (
              <VoidRecord
                name="void-closing"
                title={texts.void}
                body={texts.voidBody}
                ownVoidUntil={closing.own_void_until}
                change={(reason) => voidClosing(client, closing.id, reason)}
              />
            ) : null}
          </>
        )}
      </OpenedDocument>
    </RoleOnly>
  )
}

function Difference({ closing }: { closing: CashClosing }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const checking = useMutation({
    mutationFn: () => checkClosing(client, closing.id),
    onSettled: () => refreshRecords(queryClient),
  })
  return (
    <section className="flex flex-col items-start gap-2">
      <h2 className="title text-2xl">{describeDifference(closing.difference)}</h2>
      {closing.note ? <p className="break-words">{closing.note}</p> : null}
      {closing.checked_at ? (
        <p className="text-muted-foreground">
          {texts.checkedBy
            .replace('{name}', () => closing.checked_by_name ?? messages.history.system)
            .replace('{time}', formatDayAndTime(closing.checked_at))}
        </p>
      ) : null}
      {closing.can_check ? (
        <>
          <p className="text-muted-foreground">{texts.checkBody}</p>
          <Button
            variant="outline"
            pending={checking.isPending}
            onClick={() => checking.mutate()}
          >
            {texts.check}
          </Button>
          <FormError error={checking.error} />
        </>
      ) : null}
    </section>
  )
}
