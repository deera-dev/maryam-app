import type { ReactNode } from 'react'
import type { IconName } from '@/shared/icons/shapes'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { EmptyList } from './empty-list'
import { ListRows } from './list-rows'
import type { ListTable } from './list-table'
import { MoreRows } from './more-rows'
import { RowSkeleton } from './row-skeleton'
import type { ListChoices, useListedRows } from './use-listed-rows'

type ListResultsProps<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
> = {
  label: string
  icon?: IconName | undefined
  list: ReturnType<typeof useListedRows<Row, Sort, FilterId>>
  choices: ListChoices<Sort, FilterId>
  empty: ReactNode
  table?: ListTable<Row, NoInfer<Sort>> | null | undefined
  isGrid?: boolean
  children: (row: Row) => ReactNode
}

export function ListResults<
  Row extends { id: string },
  Sort extends string,
  FilterId extends string,
>({
  label,
  icon,
  list,
  choices,
  empty,
  table,
  isGrid = false,
  children,
}: ListResultsProps<Row, Sort, FilterId>) {
  const { rows } = list

  if (rows === undefined) {
    return list.isError ? (
      <RetryMessage error={list.error} onRetry={() => list.refetch()} />
    ) : (
      <RowSkeleton isGrid={isGrid} />
    )
  }
  if (rows.length === 0 && list.isNarrowed) {
    return (
      <div className="flex flex-col items-start gap-4 py-6">
        <p>{messages.list.nothing}</p>
        <Button
          variant="outline"
          onClick={() => {
            choices.clearFilters()
            choices.changeSearch('')
          }}
        >
          {messages.list.clear}
        </Button>
      </div>
    )
  }
  if (rows.length === 0) return <EmptyList icon={icon}>{empty}</EmptyList>
  return (
    <>
      <ListRows
        label={label}
        rows={rows}
        isBusy={list.isPlaceholderData}
        table={table}
        sort={choices.sort as Sort}
        onSort={choices.changeSort}
        isGrid={isGrid}
      >
        {children}
      </ListRows>
      <MoreRows {...list} />
    </>
  )
}
