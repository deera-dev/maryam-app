import { ArrowDownUp, Check, ListFilter as FilterIcon, X } from 'lucide-react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { ChoiceChips } from '@/shared/ui/choice-chips'
import { Sheet } from '@/shared/ui/sheet'
import { DateRange, describeDates } from './date-range'
import type { ChosenFilters, ListFilter } from './use-list-choices'

type FilterProps<FilterId extends string> = {
  filters: ListFilter<FilterId>[]
  chosen: ChosenFilters<FilterId>
  onChange: (id: FilterId, values: string[]) => void
  onClear: () => void
}

export function FilterSheet<FilterId extends string>({
  name,
  filters,
  chosen,
  onChange,
  onClear,
}: FilterProps<FilterId> & { name: string }) {
  const amount = filters
    .filter(({ isShownAbove }) => !isShownAbove)
    .reduce(
      (total, { id, isDates }) =>
        total + (isDates ? 1 : chosen[id].length) * Number(chosen[id].length > 0),
      0,
    )
  return (
    <Sheet
      name={name}
      title={messages.list.filter}
      trigger={
        <Button variant="outline" size="sm">
          <FilterIcon aria-hidden className="size-5" />
          {messages.list.filter}
          {amount > 0 ? <span>({amount})</span> : null}
        </Button>
      }
    >
      {(close) => (
        <>
          {filters.map(({ id, label, options, isDates }) =>
            isDates ? (
              <DateRange
                key={id}
                label={label}
                chosen={chosen[id]}
                onChange={(values) => onChange(id, values)}
              />
            ) : (
              <ChoiceChips
                key={id}
                label={label}
                options={options}
                chosen={chosen[id]}
                onChange={(values) => onChange(id, values)}
              />
            ),
          )}
          <Button onClick={close}>{messages.list.show}</Button>
          {amount > 0 ? (
            <Button variant="outline" onClick={onClear}>
              {messages.list.clear}
            </Button>
          ) : null}
        </>
      )}
    </Sheet>
  )
}

type SortSheetProps<Sort extends string> = {
  name: string
  sorts: Partial<Record<Sort, string>>
  chosen: Sort
  onChange: (sort: Sort) => void
}

export function SortSheet<Sort extends string>({
  name,
  sorts,
  chosen,
  onChange,
}: SortSheetProps<Sort>) {
  return (
    <Sheet
      name={name}
      title={messages.list.sort}
      trigger={
        <Button
          variant="outline"
          size="sm"
          aria-label={`${messages.list.sort}: ${sorts[chosen]}`}
        >
          <ArrowDownUp aria-hidden className="size-5" />
          {sorts[chosen]}
        </Button>
      }
    >
      {(close) => (
        <div className="panel overflow-hidden px-4 *:last:border-b-0">
          {(Object.keys(sorts) as Sort[]).map((sort) => (
            <button
              key={sort}
              type="button"
              aria-pressed={sort === chosen}
              className="-mx-4 flex min-h-15 w-[calc(100%+2rem)] items-center justify-between gap-4 border-b px-4 py-2 text-left font-semibold outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset"
              onClick={() => {
                onChange(sort)
                close()
              }}
            >
              {sorts[sort]}
              {sort === chosen ? (
                <Check aria-hidden className="size-6 text-primary" />
              ) : null}
            </button>
          ))}
        </div>
      )}
    </Sheet>
  )
}

export function ActiveFilters<FilterId extends string>({
  filters,
  chosen,
  onChange,
  onClear,
}: FilterProps<FilterId>) {
  const active = filters.flatMap(({ id, options, isDates, isShownAbove }) => {
    if (isShownAbove) return []
    if (isDates) {
      const label = describeDates(chosen[id])
      return label ? [{ id, value: 'dates', label, rest: [] }] : []
    }
    return options
      .filter(({ value }) => chosen[id].includes(value))
      .map(({ value, label }) => {
        const rest = chosen[id].filter((other) => other !== value)
        return { id, value, label, rest }
      })
  })
  if (active.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-2">
      {active.map(({ id, value, label, rest }) => (
        <Button
          key={`${id}:${value}`}
          variant="outline"
          size="sm"
          className="max-w-full shrink bg-wash font-semibold"
          aria-label={messages.list.removeFilter.replace('{name}', label)}
          onClick={() => onChange(id, rest)}
        >
          <span className="min-w-0 truncate">{label}</span>
          <X aria-hidden className="size-5 shrink-0" />
        </Button>
      ))}
      <Button variant="link" size="inline" onClick={onClear}>
        {messages.list.clear}
      </Button>
    </div>
  )
}
