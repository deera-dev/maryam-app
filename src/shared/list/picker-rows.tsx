import { Check } from 'lucide-react'
import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { MoreRows } from './more-rows'
import { RowSkeleton } from './row-skeleton'
import { SearchField } from './search-field'
import { pageSize, useRows } from './use-rows'

type PickerPage = { search: string; after_id: string | undefined; page_size: number }

export type PickerRowsProps<Row extends { id: string }> = {
  title: string
  searchLabel: string
  queryKey: string[]
  leaveOut?: string
  picked?: readonly string[] | undefined
  loadPage: (page: PickerPage) => Promise<Row[]>
  onPick: (row: Row) => void
  children: (row: Row) => ReactNode
}

function moveBetweenRows(event: KeyboardEvent<HTMLElement>) {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
  if (!step) return
  const stops = [
    ...event.currentTarget.querySelectorAll<HTMLElement>('input, li > button'),
  ]
  const next = stops[stops.indexOf(event.target as HTMLElement) + step]
  if (!next) return
  event.preventDefault()
  next.focus()
}

export function PickerRows<Row extends { id: string }>(props: PickerRowsProps<Row>) {
  const { title, searchLabel, queryKey, leaveOut, picked, loadPage, onPick } = props
  const [search, setSearch] = useState('')
  const [isAsked, setAsked] = useState(false)
  const listRef = useRef<HTMLUListElement>(null)
  const list = useRows<Row>({
    queryKey: [...queryKey, 'picker', search],
    loadPage: (afterId) => loadPage({ search, after_id: afterId, page_size: pageSize }),
  })
  const rows = list.rows?.filter((row) => row.id !== leaveOut)
  const isCurrent = rows !== undefined && !list.isPlaceholderData

  useEffect(() => {
    if (!isAsked || !isCurrent) return
    setAsked(false)
    const [only, ...others] = rows
    if (!only || others.length > 0) {
      listRef.current?.querySelector('button')?.focus()
      return
    }
    onPick(only)
    if (picked) setSearch('')
  }, [isAsked, isCurrent, rows, picked, onPick])

  return (
    <fieldset className="contents" onKeyDown={moveBetweenRows}>
      <SearchField
        label={searchLabel}
        value={search}
        onChange={setSearch}
        onEnter={() => setAsked(true)}
        startsHere
      />
      {rows === undefined && list.isError ? (
        <RetryMessage error={list.error} onRetry={() => list.refetch()} />
      ) : null}
      {rows === undefined && !list.isError ? <RowSkeleton /> : null}
      {rows?.length === 0 ? <p>{messages.list.nothing}</p> : null}
      {rows && rows.length > 0 ? (
        <ul ref={listRef} aria-label={title} className="panel overflow-hidden px-4">
          {rows.map((row) => (
            <li key={row.id} className="border-b last:border-b-0">
              <button
                type="button"
                aria-pressed={picked?.includes(row.id)}
                className="-mx-4 flex min-h-16 w-[calc(100%+2rem)] items-center justify-between gap-3 px-4 py-2 text-left outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset aria-pressed:bg-wash"
                onClick={() => onPick(row)}
              >
                <span className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                  {props.children(row)}
                </span>
                {picked?.includes(row.id) ? (
                  <Check aria-hidden className="size-6 shrink-0 text-primary" />
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <MoreRows {...list} />
    </fieldset>
  )
}
