import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Facts } from '@/shared/records/facts'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { MoneyField } from '@/shared/ui/money-field'
import { Sheet } from '@/shared/ui/sheet'
import { getResellerDebt, setDebtLimit } from './reseller-requests'

const texts = messages.reseller

function useResellerDebt(resellerId: string) {
  const client = useClient()
  return useQuery({
    queryKey: ['resellers', 'debt', resellerId],
    queryFn: () => getResellerDebt(client, resellerId),
    enabled: resellerId !== '',
  })
}

export function ResellerDebt({ resellerId }: { resellerId: string }) {
  const { data: owed } = useResellerDebt(resellerId)
  if (!owed) return null
  const { debt_limit } = owed
  return (
    <div className="flex flex-col items-stretch gap-3">
      <Facts
        facts={[
          { label: texts.unpaid, value: formatRupiah(owed.unpaid) },
          {
            label: texts.credit,
            value: owed.credit > 0 ? formatRupiah(owed.credit) : null,
          },
          {
            label: texts.debtLimit,
            value: debt_limit === null ? texts.noLimit : formatRupiah(debt_limit),
          },
          {
            label: texts.debtUsed,
            value: debt_limit === null ? null : formatRupiah(Math.max(owed.debt, 0)),
          },
        ]}
      />
      {owed.can_change_limit ? (
        <Sheet
          name="debt-limit"
          title={texts.setLimit}
          trigger={
            <Button variant="outline" className="self-start">
              {texts.setLimit}
            </Button>
          }
        >
          {(close) => (
            <LimitForm resellerId={resellerId} limit={debt_limit} onSaved={close} />
          )}
        </Sheet>
      ) : null}
    </div>
  )
}

type LimitFormProps = { resellerId: string; limit: number | null; onSaved: () => void }

function LimitForm({ resellerId, limit, onSaved }: LimitFormProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState(limit === null ? '' : String(limit))
  const saving = useMutation({
    mutationFn: () =>
      setDebtLimit(client, resellerId, amount === '' ? null : Number(amount)),
    onSuccess: () => {
      onSaved()
      toast(messages.form.saved)
    },
    onSettled: () => refreshRecords(queryClient),
  })
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        saving.mutate()
      }}
    >
      <p>{texts.setLimitBody}</p>
      <MoneyField
        label={texts.debtLimit}
        hint={texts.limitHint}
        mayBeZero
        value={amount}
        onChange={setAmount}
      />
      <FormError error={saving.error} />
      <Button type="submit" pending={saving.isPending}>
        {messages.form.save}
      </Button>
    </form>
  )
}

export function DebtNotice({ resellerId }: { resellerId: string }) {
  const { data: owed } = useResellerDebt(resellerId)
  if (!owed || owed.debt_limit === null) return null
  const isFull = owed.debt >= owed.debt_limit
  return (
    <p className={isFull ? 'px-5 text-destructive' : 'px-5 text-muted-foreground'}>
      {(isFull ? texts.limitReached : texts.withinLimit)
        .replace('{debt}', formatRupiah(Math.max(owed.debt, 0)))
        .replace('{limit}', formatRupiah(owed.debt_limit))}
    </p>
  )
}
