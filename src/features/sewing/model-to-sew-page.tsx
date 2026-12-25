import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Tabs } from '@/shared/ui/tabs'
import { ModelCards } from './model-cards'
import { getModelToSew } from './model-requests'
import { ModelWageForm } from './model-wage-form'
import { sewingReaders } from './sewing-roles'

const texts = messages.sewing

export function ModelToSewPage() {
  return (
    <RoleOnly title={texts.title} roles={sewingReaders}>
      <OpenModel />
    </RoleOnly>
  )
}

function OpenModel() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { modelId = '' } = useParams({ strict: false })
  const model = useQuery({
    queryKey: ['sewing_cards', 'model', modelId],
    queryFn: () => getModelToSew(client, modelId),
  })
  const back = <BackLink to="/sewing">{texts.title}</BackLink>

  if (model.data === undefined) {
    return model.isError ? (
      <RetryPage error={model.error} onRetry={() => model.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (model.data === null) {
    return <ScreenMessage title={messages.settings.notFound} back={back} />
  }
  const wage = {
    id: 'wage',
    label: messages.modelWage.title,
    content: <ModelWageForm model={model.data} />,
  }
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={model.data.code} isRecord back={back} />
      <Tabs
        tabs={[
          {
            id: 'cards',
            label: messages.sewingCard.title,
            content: <ModelCards model={model.data} />,
          },
          ...(managesBrand(brand) ? [wage] : []),
        ]}
      />
    </section>
  )
}
