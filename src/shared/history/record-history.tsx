import { useClient } from '@/lib/supabase'
import { formatDayAndTime } from '@/shared/format'
import { MoreRows } from '@/shared/list/more-rows'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { pageSize, useRows } from '@/shared/list/use-rows'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import {
  describeEntry,
  groupEntries,
  type HistoryEntry,
  type HistoryTables,
} from './describe-history'

type RecordHistoryProps = { table: string; recordId: string; tables: HistoryTables }

export function RecordHistory({ table, recordId, tables }: RecordHistoryProps) {
  const client = useClient()
  const history = useRows<HistoryEntry>({
    queryKey: ['history', table, recordId],
    loadPage: async (afterId) => {
      const { data, error } = await client.rpc('list_record_history', {
        table_name: table,
        record_id: recordId,
        page_size: pageSize,
        ...(afterId ? { after_id: afterId } : {}),
      })
      if (error) throw error
      return data as HistoryEntry[]
    },
  })

  if (history.rows === undefined) {
    return history.isError ? (
      <RetryMessage error={history.error} onRetry={() => history.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  if (history.rows.length === 0) return <p className="py-4">{messages.history.nothing}</p>
  return (
    <>
      <ol>
        {groupEntries(history.rows).map((group) => (
          <HistoryItem key={group[0]?.id} group={group} tables={tables} />
        ))}
      </ol>
      <MoreRows {...history} />
    </>
  )
}

function HistoryItem({
  group,
  tables,
}: {
  group: HistoryEntry[]
  tables: HistoryTables
}) {
  const [first] = group
  if (!first) return null
  const givers = new Set(
    group.map((entry) => entry.permission_granted_by).filter(Boolean),
  )
  return (
    <li className="flex flex-col gap-1 border-b py-4">
      {group.flatMap((entry) =>
        describeEntry(entry, tables).map((line) => (
          <p key={`${entry.id}:${line}`} className="break-words font-semibold">
            {line}
          </p>
        )),
      )}
      {first.reason ? (
        <p className="break-words">
          {messages.history.reason.replace('{reason}', first.reason)}
        </p>
      ) : null}
      <p className="text-muted-foreground">
        {messages.history.by
          .replace('{name}', first.staff_name ?? messages.history.system)
          .replace('{time}', formatDayAndTime(first.occurred_at))}
        {[...givers].map((name) =>
          messages.history.permission.replace('{name}', name ?? ''),
        )}
      </p>
    </li>
  )
}
