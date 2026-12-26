import { useInfiniteQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { type Change, describeEntries } from './describe-save'
import { listSavedEntries, type Save } from './history-requests'

const texts = messages.historyList
const shownAtFirst = 3

type ChangeListProps = { save: Save; mainName: string; changes: Change[] }

export function ChangeList({ save, mainName, changes }: ChangeListProps) {
  const [isOpen, setIsOpen] = useState(false)
  const rest = useRestOfSave(save, isOpen)
  const pages = isOpen ? (rest.data?.pages ?? []) : []
  const more = pages.flatMap(({ entries, names }) =>
    describeEntries({ entries, names, reason: save.reason }, mainName),
  )
  const shown = isOpen ? [...changes, ...more] : changes.slice(0, shownAtFirst)
  const loaded = pages.reduce(
    (sum, page) => sum + page.entries.length,
    save.entries.length,
  )
  const left = save.entry_count - loaded
  const isLong = left > 0 || changes.length > shownAtFirst || isOpen

  return (
    <>
      {shown.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {shown.flatMap(({ id, lines }) =>
            lines.map((line) => (
              <li key={`${id}:${line}`} className="break-words">
                {line.replaceAll('Rp ', 'Rp\u00a0')}
              </li>
            )),
          )}
        </ul>
      ) : (
        <p>{messages.history.otherChange}</p>
      )}
      {rest.isError ? <FormError error={rest.error} /> : null}
      {isLong ? (
        <div className="relative z-10 flex flex-wrap gap-x-5 gap-y-1 self-start">
          {isOpen && left > 0 ? (
            <Button
              variant="link"
              size="inline"
              pending={rest.isFetching}
              onClick={() => rest.fetchNextPage()}
            >
              {texts.next.replace('{amount}', formatNumber(left))}
            </Button>
          ) : null}
          <Button
            variant="link"
            size="inline"
            aria-expanded={isOpen}
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen
              ? texts.fewer
              : texts.more.replace('{amount}', formatNumber(save.entry_count))}
          </Button>
        </div>
      ) : null}
    </>
  )
}

function useRestOfSave({ id, entries, entry_count }: Save, isOpen: boolean) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const last = entries.at(-1)?.entry_order ?? 0
  return useInfiniteQuery({
    queryKey: ['history', 'save', brand.id, id],
    enabled: isOpen && entry_count > last,
    initialPageParam: last,
    queryFn: ({ pageParam }) => listSavedEntries(client, brand.id, id, pageParam),
    getNextPageParam: (page) => {
      const order = page.entries.at(-1)?.entry_order ?? entry_count
      return order < entry_count ? order : undefined
    },
  })
}
