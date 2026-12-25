import { Link } from '@tanstack/react-router'
import { ChevronRight } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatMoment } from '@/shared/format'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { rowClasses } from '@/shared/records/record-row'
import { BackLink } from '@/shared/records/role-only'
import { listDrafts } from './draft-list'

const texts = messages.drafts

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
      icon="clipboard"
      title={texts.title}
      back={<BackLink to="/account">{messages.account.title}</BackLink>}
      searchLabel={texts.search}
      sorts={texts.sorts}
      filters={filters}
      queryKey={['drafts', brand.id]}
      loadPage={(page) => listDrafts(client, brand.id, page)}
      empty={texts.empty}
    >
      {({ title, link, lastEditedBy, editingBy, updatedAt }) => (
        <Link {...link} className={rowClasses}>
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
