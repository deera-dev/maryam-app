import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RetryMessage } from '@/shared/retry-message'
import { listUnspreadCuts, saveSpreads, type UnspreadCut } from './spread-requests'
import { cutDirectory, fillCodes, readSpreads } from './spread-rows'
import { spreadRules } from './spread-rules'
import { SpreadsFields } from './spreads-fields'

const texts = messages.cuttingWage

export function SpreadsPage() {
  return (
    <NewRecordPage
      title={texts.fill}
      formName="cutting_spreads"
      page={{ to: '/cutting/spreads' }}
      listPage={{ to: '/products/costs' }}
      listTitle={messages.productModelCost.title}
      roles={cuttingRecorders}
    >
      {(draftId) => <OpenCuts draftId={draftId} />}
    </NewRecordPage>
  )
}

type OpenCutsProps = { draftId: string | undefined }

function OpenCuts({ draftId }: OpenCutsProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const cuts = useQuery({
    queryKey: ['product_models', 'without-spreads', brand.id],
    queryFn: () => listUnspreadCuts(client, brand.id),
  })

  if (!cuts.data) {
    return cuts.isError ? (
      <RetryMessage error={cuts.error} onRetry={() => cuts.refetch()} />
    ) : (
      <Loading />
    )
  }
  if (cuts.data.length === 0) return <p>{texts.allFilled}</p>
  return <SpreadsForm key={cuts.data.length} draftId={draftId} cuts={cuts.data} />
}

function SpreadsForm({ draftId, cuts }: OpenCutsProps & { cuts: UnspreadCut[] }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const directory = useMemo(() => cutDirectory(cuts), [cuts])
  const rules = useMemo(() => spreadRules(directory), [directory])

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'cutting_spreads', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={{ rows: texts.fieldShort }}
      isWide
      load={async () => ({ rows: fillCodes(cuts) })}
      save={({ rows }, draft) => saveSpreads(client, brand.id, rows, draft)}
      onSaved={() => refreshRecords(queryClient)}
      total={(form) => (
        <span className="title break-words text-2xl">
          {texts.filled.replace(
            '{amount}',
            String(readSpreads(form.watch('rows'), directory).cuts.length),
          )}
        </span>
      )}
    >
      {(form) => <SpreadsFields form={form} directory={directory} />}
    </DraftForm>
  )
}
