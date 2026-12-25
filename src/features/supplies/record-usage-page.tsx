import { useNavigate, useSearch } from '@tanstack/react-router'
import { useRef } from 'react'
import { type AppClient, useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm, type DraftKey } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { UsageFields } from './usage-fields'
import { type UsageOutput, usageRules } from './used-supplies'

const texts = messages.supplyUsage

const labels = {
  product_model_id: messages.cutting.code,
  used_on: texts.date,
  usages: texts.supplies,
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
      {(draftId) => <UsageForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function UsageForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const usedModel = useRef('')
  const { model = '' }: { model?: string } = useSearch({ strict: false })

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'supply_usage', recordId: null }}
      draftId={draftId}
      rules={usageRules}
      labels={labels}
      duplicate={{ field: 'usages', message: texts.alreadySaved }}
      load={async () => ({
        product_model_id: model,
        used_on: today(),
        usages: '[]',
        note: '',
      })}
      save={async (values, draft) => {
        await recordSupplyUsages(client, brand.id, values, draft)
        usedModel.current = values.product_model_id
      }}
      onSaved={() =>
        navigate({
          to: '/products/$modelId',
          params: { modelId: usedModel.current },
          replace: true,
        })
      }
    >
      {(form) => <UsageFields form={form} />}
    </DraftForm>
  )
}

async function recordSupplyUsages(
  client: AppClient,
  brandId: string,
  values: UsageOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_supply_usages', {
    ...values,
    brand_id: brandId,
    ...draft,
  })
  if (error) throw error
}
