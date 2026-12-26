import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { EmptyList } from '@/shared/list/empty-list'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { Tabs } from '@/shared/ui/tabs'
import { type FixedCostSheet, getFixedCosts } from './fixed-cost-requests'
import { FixedCostsForm } from './fixed-costs-form'
import { SheetContent } from './sheet-content'
import { SheetList } from './sheet-list'

const texts = messages.fixedCost

export function FixedCostsPage() {
  return (
    <RoleOnly title={texts.title} roles="owner">
      <OpenedCosts />
    </RoleOnly>
  )
}

function OpenedCosts() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const current = useQuery({
    queryKey: ['fixed_costs', 'current', brand.id],
    queryFn: () => getFixedCosts(client, brand.id),
  })
  if (current.data === undefined) {
    return current.isError ? (
      <RetryPage error={current.error} onRetry={() => current.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  return <CostTabs key={current.data?.id ?? 'none'} current={current.data} />
}

function CostTabs({ current }: { current: FixedCostSheet | null }) {
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader
        title={texts.title}
        back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
      />
      <p className="max-w-xl">{texts.body}</p>
      <Tabs
        first={current ? 'now' : 'change'}
        tabs={[
          {
            id: 'now',
            label: texts.now,
            content: current ? (
              <SheetContent sheet={current} />
            ) : (
              <EmptyList icon="coins">{texts.empty}</EmptyList>
            ),
          },
          { id: 'change', label: texts.change, content: <FixedCostsForm /> },
          { id: 'all', label: texts.all, content: <SheetList /> },
        ]}
      />
    </section>
  )
}
