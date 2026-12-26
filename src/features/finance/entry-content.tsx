import { useClient } from '@/lib/supabase'
import { formatDay, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { VoidRecord } from '@/shared/records/void-record'
import { TotalPanel } from '@/shared/ui/total-panel'
import { type CashEntry, voidEntry } from './entry-requests'

const texts = messages.cashEntry

function factsOf(entry: CashEntry) {
  const accountLabel = {
    money_in: texts.into,
    money_out: texts.from,
    transfer: messages.cashTransfer.from,
    opening_balance: messages.cash.account,
  }[entry.kind]
  return [
    [texts.kind, texts.entryKinds[entry.kind]],
    [messages.cash.category, entry.category_name],
    [accountLabel, entry.cash_account_name],
    [messages.cashTransfer.to, entry.to_account_name],
    [
      messages.cashTransfer.feeShort,
      entry.fee > 0
        ? `${formatRupiah(entry.fee)}, ${messages.cashTransfer.feeHint}`
        : null,
    ],
    [messages.cash.day, formatDay(entry.occurred_on)],
    [messages.purchase.noteShort, entry.note],
  ].filter(([, value]) => value)
}

export function EntryContent({ entry }: { entry: CashEntry }) {
  const client = useClient()
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <TotalPanel
        label={texts.entryKinds[entry.kind]}
        total={formatRupiah(entry.amount)}
      />
      <dl className="panel flex flex-col gap-3 p-4">
        {factsOf(entry).map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="break-words font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <RecordStamps record={entry} />
      {entry.can_void ? (
        <VoidRecord
          name="void-cash-entry"
          title={texts.void}
          body={texts.voidBody}
          ownVoidUntil={entry.own_void_until}
          change={(reason) => voidEntry(client, entry.id, reason)}
        />
      ) : null}
    </div>
  )
}
