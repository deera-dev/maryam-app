import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatMoment } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { messages } from '@/shared/messages'
import { listDrafts } from './draft-list'

const texts = messages.drafts

const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }))

const filters = [
  { id: 'forms' as const, label: texts.form, options: toOptions(texts.forms) },
  { id: 'owners' as const, label: texts.owner, options: toOptions(texts.owners) },
]

export function DraftsPage() {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <ListScreen
      key={brand.id}
      screen="drafts"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['drafts', brand.id]}
      loadPage={(page) => listDrafts(client, brand.id, page)}
      empty={<p className="py-4">{texts.empty}</p>}
    >
      {({ title, link, lastEditedBy, editingBy, updatedAt }) => (
        <Link
          {...link}
          className="flex min-h-18 items-center gap-3 py-3 outline-none hover:bg-field focus-visible:ring-[3px] focus-visible:ring-primary/50"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="break-words font-bold text-lg">{title}</span>
            <span className="break-words text-muted-foreground">
              {editingBy
                ? messages.draft.beingFilledIn(editingBy)
                : texts.lastEdited
                    .replace('{name}', lastEditedBy)
                    .replace('{time}', formatMoment(updatedAt))}
            </span>
          </span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      )}
    </ListScreen>
  )
}
