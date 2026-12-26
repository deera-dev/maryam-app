import { useQuery } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useMemo, useRef, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { writeRows } from '@/shared/entry-table/entry-rows'
import { formatNumber, today } from '@/shared/format'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { RetryMessage } from '@/shared/retry-message'
import { type UsageDirectory, usageDirectory } from './usage-directory'
import { UsageFields } from './usage-fields'
import { loadUsageChoices, recordModelSupplies } from './usage-requests'
import { readUsages } from './usage-rows'
import { usageRules } from './usage-rules'

const texts = messages.supplyUsage

const labels = {
  rows: texts.supplies,
  used_on: texts.date,
  note: messages.purchase.noteShort,
}

export function RecordUsagePage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="supply_usage"
      page={{ to: '/supplies/use' }}
      listPage={{ to: '/supplies' }}
      listTitle={messages.supply.title}
    >
      {(draftId) => <OpenUsage draftId={draftId} />}
    </NewRecordPage>
  )
}

type OpenUsageProps = { draftId: string | undefined }

function OpenUsage({ draftId }: OpenUsageProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const choices = useQuery({
    queryKey: ['supplies', 'usage-choices', brand.id],
    queryFn: () => loadUsageChoices(client, brand.id),
  })
  const directory = useMemo(
    () => choices.data && usageDirectory(choices.data),
    [choices.data],
  )
  if (directory) return <UsageForm draftId={draftId} directory={directory} />
  if (!choices.isError) return <Loading />
  return <RetryMessage error={choices.error} onRetry={() => choices.refetch()} />
}

function UsageForm({
  draftId,
  directory,
}: OpenUsageProps & { directory: UsageDirectory }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [saveId] = useState(() => crypto.randomUUID())
  const usedModels = useRef<string[]>([])
  const rules = useMemo(() => usageRules(directory), [directory])
  const { model = '' }: { model?: string } = useSearch({ strict: false })
  const asked = directory.models.choices.find(({ id }) => id === model)

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'supply_usage', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={labels}
      isWide
      duplicate={{ field: 'rows', message: texts.alreadySaved }}
      load={async () => ({
        rows: asked ? writeRows([{ model: asked.label }]) : '',
        used_on: today(),
        note: '',
      })}
      save={async (values, draft) => {
        await recordModelSupplies(
          client,
          { brand_id: brand.id, save_id: saveId },
          values,
          draft,
        )
        usedModels.current = values.rows.map(({ product_model_id }) => product_model_id)
      }}
      onSaved={() => {
        const [modelId = '', ...others] = new Set(usedModels.current)
        return others.length > 0
          ? navigate({ to: '/products/costs', replace: true })
          : navigate({ to: '/products/$modelId', params: { modelId }, replace: true })
      }}
      total={(form) => (
        <span className="title break-words text-2xl">
          {texts.count.replace(
            '{amount}',
            formatNumber(readUsages(form.watch('rows'), directory).models),
          )}
        </span>
      )}
    >
      {(form) => <UsageFields form={form} directory={directory} />}
    </DraftForm>
  )
}
