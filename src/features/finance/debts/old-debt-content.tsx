import { useClient } from '@/lib/supabase'
import { DebtStanding } from '@/shared/debts/debt-standing'
import { formatDay, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { VoidRecord } from '@/shared/records/void-record'
import { CorrectOldDebt } from './correct-old-debt'
import { type OldDebtDetail, voidOldDebt } from './old-debt-requests'

const texts = messages.openingDebt

export function OldDebtContent({ debt }: { debt: OldDebtDetail }) {
  const client = useClient()
  const facts = [
    [texts.supplier, debt.supplier_name],
    [texts.date, formatDay(debt.incurred_on)],
    [texts.dueDate, formatDay(debt.due_date)],
    [texts.owedAtFirst, formatRupiah(debt.amount)],
  ]
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <p>{texts.about}</p>
      {debt.voided_at ? null : <DebtStanding debt={debt} />}
      <dl className="panel flex flex-col gap-3 p-4">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      {debt.can_void ? <CorrectOldDebt debt={debt} /> : null}
      <RecordStamps record={debt} />
      {debt.can_void ? (
        <VoidRecord
          name="void-opening-debt"
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={debt.own_void_until}
          change={(reason) => voidOldDebt(client, debt.id, reason)}
        />
      ) : null}
    </div>
  )
}
