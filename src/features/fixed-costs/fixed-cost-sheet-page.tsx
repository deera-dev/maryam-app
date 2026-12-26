import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { RecordHistory } from '@/shared/history/record-history'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Tabs } from '@/shared/ui/tabs'
import { fixedCostHistory } from './fixed-cost-history'
import { getFixedCosts } from './fixed-cost-requests'
import { SheetContent } from './sheet-content'

const texts = messages.fixedCost

export function FixedCostSheetPage() {
  return (
    <RoleOnly title={texts.title} roles="owner">
      <OpenedSheet />
    </RoleOnly>
  )
}

function OpenedSheet() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { sheetId = '' } = useParams({ strict: false })
  const sheet = useQuery({
    queryKey: ['fixed_costs', 'sheet', brand.id, sheetId],
    queryFn: () => getFixedCosts(client, brand.id, sheetId),
  })
  const back = <BackLink to="/settings/fixed-costs">{texts.title}</BackLink>

  if (sheet.data === undefined) {
    return sheet.isError ? (
      <RetryPage error={sheet.error} onRetry={() => sheet.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (sheet.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader
        title={texts.since.replace('{from}', formatDay(sheet.data.starts_on))}
        isRecord
        back={back}
      />
      <Tabs
        tabs={[
          {
            id: 'content',
            label: messages.settings.content,
            content: <SheetContent sheet={sheet.data} />,
          },
          {
            id: 'history',
            label: messages.history.title,
            content: (
              <RecordHistory
                table="fixed_cost_sheets"
                recordId={sheetId}
                tables={fixedCostHistory}
              />
            ),
          },
        ]}
      />
    </section>
  )
}
