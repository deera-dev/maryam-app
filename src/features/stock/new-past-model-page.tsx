import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { type AppClient, useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm, type DraftKey } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import {
  PastModelFields,
  type PastModelOutput,
  pastModelLabels,
  pastModelRules,
} from './past-model-fields'

const texts = messages.pastModel

export function NewPastModelPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="past_model"
      page={{ to: '/stock/past-models/new' }}
      listPage={{ to: '/stock/openings/new' }}
      listTitle={messages.openingStock.add}
    >
      {(draftId) => <PastModelForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function PastModelForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const [modelId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'past_model', recordId: null }}
      draftId={draftId}
      rules={pastModelRules}
      labels={pastModelLabels}
      duplicate={{ field: 'sequence_number', message: texts.duplicate }}
      load={async () => ({
        cutter_id: '',
        sequence_number: '',
        main_fabric_id: '',
        cut_on: '',
        note: '',
      })}
      save={(values, draft) =>
        recordPastModel(
          client,
          { brand_id: brand.id, product_model_id: modelId },
          values,
          draft,
        )
      }
      onSaved={() =>
        navigate({ to: '/stock/openings/new', search: { model: modelId }, replace: true })
      }
    >
      {(form) => (
        <>
          <p>{texts.body}</p>
          <PastModelFields form={form} />
        </>
      )}
    </DraftForm>
  )
}

async function recordPastModel(
  client: AppClient,
  ids: { brand_id: string; product_model_id: string },
  values: PastModelOutput,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_past_model', { ...ids, ...values, ...draft })
  if (error) throw error
}
