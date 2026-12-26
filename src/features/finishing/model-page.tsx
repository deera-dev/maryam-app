import { useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { RecordRows } from '@/shared/list/record-rows'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Tabs } from '@/shared/ui/tabs'
import { listDefects } from './defect-requests'
import { DefectRow } from './defect-row'
import { finishingReaders } from './finishing-roles'
import { ModelProgress } from './model-progress'
import { useFinishingModel } from './opened-model'
import { useDefectFilters } from './use-defect-filters'
import { useWorkFilters } from './use-work-filters'
import { listWork } from './work-requests'
import { WorkRow } from './work-row'

const { finishingWork: work, finishingDefect: defect } = messages

export function ModelPage() {
  return (
    <RoleOnly title={messages.finishing.title} roles={finishingReaders}>
      <OpenModel />
    </RoleOnly>
  )
}

function OpenModel() {
  const { modelId = '' } = useParams({ strict: false })
  const model = useFinishingModel(modelId)
  const back = <BackLink to="/finishing">{messages.finishing.title}</BackLink>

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
  return (
    <section className="flex flex-col gap-4 pb-6">
      <ScreenHeader title={model.data.code} isRecord back={back} />
      <Tabs
        tabs={[
          {
            id: 'progress',
            label: messages.finishing.tasks,
            content: <ModelProgress model={model.data} />,
          },
          { id: 'work', label: work.title, content: <WorkOfModel modelId={modelId} /> },
          {
            id: 'defects',
            label: defect.short,
            content: <DefectsOfModel modelId={modelId} />,
          },
        ]}
      />
    </section>
  )
}

function WorkOfModel({ modelId }: { modelId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { code: _code, ...sorts } = work.sorts
  return (
    <RecordRows
      label={work.title}
      searchLabel={work.searchOfModel}
      sorts={sorts}
      filters={useWorkFilters()}
      empty={work.emptyOfModel}
      queryKey={['finishing', 'work', brand.id, 'of-model', modelId]}
      loadPage={(page) => listWork(client, brand.id, page, modelId)}
    >
      {(row) => <WorkRow work={row} namesModel={false} />}
    </RecordRows>
  )
}

function DefectsOfModel({ modelId }: { modelId: string }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { code: _code, ...sorts } = defect.sorts
  return (
    <RecordRows
      label={defect.title}
      searchLabel={defect.searchOfModel}
      sorts={sorts}
      filters={useDefectFilters()}
      empty={defect.emptyOfModel}
      queryKey={['finishing', 'defects', brand.id, 'of-model', modelId]}
      loadPage={(page) => listDefects(client, brand.id, page, modelId)}
    >
      {(row) => <DefectRow defect={row} namesModel={false} />}
    </RecordRows>
  )
}
