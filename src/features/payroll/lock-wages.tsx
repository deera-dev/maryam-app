import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay, formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { Sheet } from '@/shared/ui/sheet'
import { BroughtNote } from './brought-note'
import { closePayroll, type PayLine } from './payroll-requests'
import { splitTransfers } from './split-transfers'

const texts = messages.payroll

type LockWagesProps = {
  payday: string
  lines: Pick<
    PayLine,
    'worker_id' | 'transfer_amount' | 'has_account' | 'waiting_deductions'
  >[]
  isAlone?: boolean
  onLocked?: () => void
}

export function LockWages(props: LockWagesProps) {
  const title = props.isAlone ? texts.lockOne : texts.lock
  return (
    <Sheet
      name="lock-wages"
      title={title}
      trigger={<Button className="sm:self-start">{title}</Button>}
    >
      {(close) => <LockForm {...props} title={title} onClosed={close} />}
    </Sheet>
  )
}

function LockForm(props: LockWagesProps & { title: string; onClosed: () => void }) {
  const { payday, lines, isAlone = false, title, onClosed, onLocked } = props
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const count = (matches: (line: LockWagesProps['lines'][number]) => boolean) =>
    lines.filter(matches).length
  const notes: [string, number][] = [
    [
      texts.withoutAccount,
      count((line) => !line.has_account && line.transfer_amount > 0),
    ],
    [texts.withWaiting, count((line) => line.waiting_deductions > 0)],
  ]
  const locking = useMutation({
    mutationFn: () =>
      closePayroll(client, {
        brand_id: brand.id,
        pays_on: payday,
        ...(isAlone ? { worker_ids: lines.map(({ worker_id }) => worker_id) } : {}),
      }),
    onSuccess: () => {
      onClosed()
      toast(texts.locked)
      onLocked?.()
    },
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <div className="flex flex-col gap-5">
      <p>
        {texts.lockBody
          .replace('{date}', formatDay(payday))
          .replace('{people}', formatNumber(lines.length))
          .replace('{total}', formatRupiah(splitTransfers(lines).paid))}
      </p>
      <BroughtNote lines={lines} />
      {notes
        .filter(([, amount]) => amount > 0)
        .map(([text, amount]) => (
          <p key={text} className="rounded-card bg-wash p-4">
            {text.replace('{people}', formatNumber(amount))}
          </p>
        ))}
      <FormError error={locking.error} />
      <Button pending={locking.isPending} onClick={() => locking.mutate()}>
        {title}
      </Button>
    </div>
  )
}
