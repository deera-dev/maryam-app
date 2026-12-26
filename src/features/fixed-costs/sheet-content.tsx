import { useClient } from '@/lib/supabase'
import { formatDay, formatDayAndTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { VoidRecord } from '@/shared/records/void-record'
import { StatusBadge } from '@/shared/ui/status-badge'
import { CostLines } from './cost-lines'
import {
  type FixedCostSheet,
  type SheetStatus,
  voidFixedCosts,
} from './fixed-cost-requests'

const texts = messages.fixedCost
const badges = {
  upcoming: 'pending',
  current: 'done',
  past: 'draft',
  replaced: 'draft',
  voided: 'voided',
} as const

export function SheetStatusBadge({ status }: { status: SheetStatus }) {
  return <StatusBadge status={badges[status]} label={texts.statuses[status]} />
}

export function describeDays({
  starts_on,
  ends_on,
}: Pick<FixedCostSheet, 'starts_on' | 'ends_on'>) {
  const text = ends_on ? texts.between : texts.since
  return text
    .replace('{from}', formatDay(starts_on))
    .replace('{until}', ends_on ? formatDay(ends_on) : '')
}

export function SheetContent({ sheet }: { sheet: FixedCostSheet }) {
  const client = useClient()
  const { model_count, changed_final_count, voided_at, status } = sheet
  const count = (text: string, amount: number) => text.replace('{amount}', String(amount))

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <SheetStatusBadge status={status} />
        <p className="font-semibold">{describeDays(sheet)}</p>
        {voided_at ? null : (
          <p>
            {model_count > 0 ? count(texts.usedBy, model_count) : texts.usedByNothing}
          </p>
        )}
      </div>
      <CostLines lines={sheet.lines} />
      {status === 'replaced' && voided_at ? (
        <p className="text-muted-foreground">
          {texts.replacedBy
            .replace('{name}', sheet.voided_by_name ?? messages.history.system)
            .replace('{time}', formatDayAndTime(voided_at))}
        </p>
      ) : (
        <RecordStamps record={sheet} />
      )}
      {voided_at ? null : (
        <VoidRecord
          name="void-fixed-costs"
          title={texts.void}
          body={
            changed_final_count > 0
              ? `${texts.voidBody} ${count(texts.voidFinals, changed_final_count)}`
              : texts.voidBody
          }
          ownVoidUntil={null}
          change={(reason) => voidFixedCosts(client, sheet.id, reason)}
        />
      )}
    </div>
  )
}
