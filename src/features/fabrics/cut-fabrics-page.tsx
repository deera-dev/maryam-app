import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { writeRows } from '@/shared/entry-table/entry-rows'
import { fabricEditors } from '@/shared/fabrics/fabric-names'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RetryMessage } from '@/shared/retry-message'
import { CutFabricFields } from './cut-fabric-fields'
import { listUnfilledCuts, recordCutFabrics } from './cut-fabric-requests'
import { readCutFabrics } from './cut-fabric-rows'
import { cutFabricRules } from './cut-fabric-rules'
import type { FabricDirectory } from './fabric-directory'
import { addCuts, buildUnfilledModels, type CutFabricContext } from './unfilled-models'
import { WithFabrics } from './with-fabrics'

const texts = messages.cutFabric

export function CutFabricsPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="cut_fabrics"
      page={{ to: '/fabrics/cuts' }}
      listPage={{ to: '/fabrics' }}
      listTitle={messages.fabric.title}
      roles={fabricEditors}
    >
      {(draftId) => (
        <WithFabrics>
          {(fabrics) => <OpenCuts draftId={draftId} fabrics={fabrics} />}
        </WithFabrics>
      )}
    </NewRecordPage>
  )
}

type OpenCutsProps = { draftId: string | undefined; fabrics: FabricDirectory }

function OpenCuts({ draftId, fabrics }: OpenCutsProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const cuts = useQuery({
    queryKey: ['product_models', 'unfilled', brand.id],
    queryFn: () => listUnfilledCuts(client, brand.id),
  })
  const context = useMemo(
    () => cuts.data && { models: buildUnfilledModels(cuts.data), fabrics },
    [cuts.data, fabrics],
  )

  if (!context) {
    return cuts.isError ? (
      <RetryMessage error={cuts.error} onRetry={() => cuts.refetch()} />
    ) : (
      <Loading />
    )
  }
  return context.models.choices.length > 0 ? (
    <CutFabricForm draftId={draftId} context={context} />
  ) : (
    <p className="max-w-xl">{texts.nothingWaits}</p>
  )
}

type CutFabricFormProps = { draftId: string | undefined; context: CutFabricContext }

function CutFabricForm({ draftId, context }: CutFabricFormProps) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const rules = useMemo(() => cutFabricRules(context), [context])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'cut_fabrics', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={{ rows: texts.table }}
      isWide
      load={async () => ({
        rows: writeRows(addCuts([], context.models.choices, context)),
      })}
      save={(values, draft) => recordCutFabrics(client, brand.id, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/fabrics' })
      }}
      total={(form) => (
        <span className="title break-words text-2xl">
          {texts.count.replace(
            '{amount}',
            String(readCutFabrics(form.watch('rows'), context).cuts.length),
          )}
        </span>
      )}
    >
      {(form) => <CutFabricFields form={form} context={context} />}
    </DraftForm>
  )
}
