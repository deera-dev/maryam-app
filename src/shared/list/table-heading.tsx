import { ArrowDownUp } from 'lucide-react'
import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'

type TableHeadingProps<Sort extends string> = {
  label: string
  sort: Sort | undefined
  chosen: Sort | undefined
  onSort: ((sort: Sort) => void) | undefined
  isName?: boolean
  isNumber?: boolean
  isShown?: boolean
}

export function TableHeading<Sort extends string>({
  label,
  sort,
  chosen,
  onSort,
  isName = false,
  isNumber = false,
  isShown = isNumber,
}: TableHeadingProps<Sort>) {
  const isChosen = sort !== undefined && sort === chosen
  return (
    <th
      scope="col"
      aria-sort={isChosen ? 'other' : undefined}
      className={cn(
        'flex items-end text-left leading-tight @4xl:table-cell @4xl:border-b @4xl:px-3 @4xl:py-3 @4xl:align-bottom @4xl:first:pl-5 @4xl:last:pr-5',
        isName && 'sr-only @4xl:not-sr-only @4xl:table-cell @4xl:px-3 @4xl:py-3',
        isNumber && 'justify-end text-right',
        !isName && !isShown && 'hidden',
        isChosen && 'text-primary',
      )}
    >
      {sort !== undefined && onSort ? (
        <button
          type="button"
          aria-label={messages.list.sortBy.replace('{name}', label)}
          className="-my-2 inline-flex min-h-11 items-end gap-1 py-2 text-[inherit] outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
          onClick={() => onSort(sort)}
        >
          {label}
          <ArrowDownUp aria-hidden className="mb-0.5 size-4 shrink-0" />
        </button>
      ) : (
        label
      )}
    </th>
  )
}
