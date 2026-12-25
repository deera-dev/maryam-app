import type { UseQueryResult } from '@tanstack/react-query'
import { RowSkeleton } from '@/shared/list/row-skeleton'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { RecordGroup } from './record-group'
import { type FoundRecord, groupByKind } from './search-requests'

const texts = messages.search

type FoundRecordsProps = {
  records: UseQueryResult<FoundRecord[]>
  search: string
  isAlone: boolean
}

export function FoundRecords({ records, search, isAlone }: FoundRecordsProps) {
  const { data, error, isError } = records
  if (!data) {
    return isError ? (
      <RetryMessage error={error} onRetry={() => records.refetch()} />
    ) : (
      <RowSkeleton />
    )
  }
  if (data.length === 0) {
    return isAlone ? (
      <div role="status" className="flex flex-col gap-1 px-3">
        <p className="font-bold text-lg">{texts.nothing}</p>
        <p className="text-muted-foreground">{texts.nothingHint}</p>
      </div>
    ) : null
  }
  return (
    <>
      {data[0]?.is_guess ? (
        <p role="status" className="px-3 text-muted-foreground">
          {texts.guesses}
        </p>
      ) : null}
      {groupByKind(data).map((group) => (
        <RecordGroup key={`${search} ${group.kind}`} group={group} search={search} />
      ))}
    </>
  )
}
