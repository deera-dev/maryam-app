import { formatDayAndTime } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.void

export type StampedRecord = {
  created_at: string
  created_by_name: string | null
  voided_at: string | null
  voided_by_name: string | null
  void_reason: string | null
}

function stamp(text: string, name: string | null, time: string) {
  return text
    .replace('{name}', name ?? messages.history.system)
    .replace('{time}', formatDayAndTime(time))
}

export function RecordStamps({ record }: { record: StampedRecord }) {
  return (
    <div className="flex flex-col gap-1 text-muted-foreground">
      <p>{stamp(texts.recordedBy, record.created_by_name, record.created_at)}</p>
      {record.voided_at ? (
        <p>
          {stamp(texts.voidedBy, record.voided_by_name, record.voided_at)}
          {'. '}
          {messages.history.reason.replace('{reason}', record.void_reason ?? '')}
        </p>
      ) : null}
    </div>
  )
}
