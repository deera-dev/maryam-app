import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { ListScreen } from '@/shared/list/list-screen'
import { toOptions } from '@/shared/list/to-options'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import {
  appItself,
  type HistorySort,
  listHistory,
  listHistoryPeople,
} from './history-requests'
import { historyTable } from './history-table'
import { SaveCard } from './save-card'

const texts = messages.historyList

export function HistoryPage() {
  return (
    <RoleOnly title={texts.title} roles="owner">
      <HistoryList />
    </RoleOnly>
  )
}

function HistoryList() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const people = useQuery({
    queryKey: ['history', 'people', brand.id],
    queryFn: () => listHistoryPeople(client, brand.id),
  })

  if (people.isError && !people.data) {
    return <RetryPage error={people.error} onRetry={() => people.refetch()} />
  }
  if (!people.data) return <LoadingPage />

  const optionsFor = (kind: 'made_changes' | 'gave_permission') =>
    people.data
      .filter((person) => person[kind])
      .map(({ id, name }) => ({ value: id, label: name }))
  const filters = [
    {
      id: 'staff' as const,
      label: texts.staff,
      options: [...optionsFor('made_changes'), { value: appItself, label: texts.app }],
    },
    { id: 'actions' as const, label: texts.action, options: toOptions(texts.actions) },
    { id: 'parts' as const, label: texts.part, options: toOptions(texts.parts) },
    { id: 'dates' as const, label: texts.day, options: [], isDates: true },
    {
      id: 'givers' as const,
      label: texts.giver,
      options: optionsFor('gave_permission'),
    },
  ].filter(({ options, isDates }) => isDates || options.length > 0)

  return (
    <ListScreen
      key={brand.id}
      screen="history"
      icon="history"
      title={texts.title}
      searchLabel={texts.search}
      sorts={texts.sorts as Record<HistorySort, string>}
      filters={filters}
      queryKey={['history', 'list', brand.id]}
      loadPage={(page) => listHistory(client, brand.id, page)}
      empty={texts.empty}
      table={historyTable}
    >
      {(save) => <SaveCard save={save} />}
    </ListScreen>
  )
}
