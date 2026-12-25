import { ChevronDown } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { FieldFrame } from '@/shared/ui/field-frame'
import { controlClasses } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { MoreRows } from './more-rows'
import { RowSkeleton } from './row-skeleton'
import { SearchField } from './search-field'
import { pageSize, useRows } from './use-rows'

type PickerPage = { search: string; after_id: string | undefined; page_size: number }

type PickerFieldProps<Row extends { id: string }> = {
  name: string
  label: string
  title: string
  searchLabel: string
  chosen: string | null
  error?: string | undefined
  queryKey: string[]
  loadPage: (page: PickerPage) => Promise<Row[]>
  onPick: (row: Row) => void
  children: (row: Row) => ReactNode
}

export function PickerField<Row extends { id: string }>(props: PickerFieldProps<Row>) {
  const { name, label, title, chosen, error, onPick } = props
  const id = useId()
  return (
    <FieldFrame id={id} label={label} error={error}>
      <Sheet
        name={name}
        title={title}
        trigger={
          <button
            id={id}
            type="button"
            aria-describedby={error ? `${id}-note` : undefined}
            className={cn(
              controlClasses,
              'flex h-auto min-h-13 items-center justify-between gap-3 py-2 text-left',
              error && 'border-destructive',
            )}
          >
            <span
              className={cn('min-w-0 break-words', !chosen && 'text-muted-foreground')}
            >
              {chosen ?? title}
            </span>
            <ChevronDown aria-hidden className="size-5 shrink-0" />
          </button>
        }
      >
        {(close) => (
          <PickerRows
            {...props}
            onPick={(row) => {
              close()
              onPick(row)
            }}
          />
        )}
      </Sheet>
    </FieldFrame>
  )
}

function PickerRows<Row extends { id: string }>({
  title,
  searchLabel,
  queryKey,
  loadPage,
  onPick,
  children,
}: PickerFieldProps<Row>) {
  const [search, setSearch] = useState('')
  const list = useRows<Row>({
    queryKey: [...queryKey, 'picker', search],
    loadPage: (afterId) => loadPage({ search, after_id: afterId, page_size: pageSize }),
  })

  return (
    <>
      <SearchField label={searchLabel} value={search} onChange={setSearch} />
      {list.rows === undefined && list.isError ? (
        <RetryMessage error={list.error} onRetry={() => list.refetch()} />
      ) : null}
      {list.rows === undefined && !list.isError ? <RowSkeleton /> : null}
      {list.rows?.length === 0 ? <p>{messages.list.nothing}</p> : null}
      {list.rows && list.rows.length > 0 ? (
        <ul aria-label={title} className="panel overflow-hidden px-4">
          {list.rows.map((row) => (
            <li key={row.id} className="border-b last:border-b-0">
              <button
                type="button"
                className="-mx-4 flex min-h-16 w-[calc(100%+2rem)] flex-col justify-center gap-1 px-4 py-2 text-left outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset"
                onClick={() => onPick(row)}
              >
                {children(row)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <MoreRows {...list} />
    </>
  )
}
