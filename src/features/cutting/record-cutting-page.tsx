import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { useOnlyChoice } from '@/shared/records/use-choices'
import { CuttingFields } from './cutting-fields'
import { recordCutting } from './cutting-requests'
import { cuttingRules } from './cutting-rules'

const texts = messages.cutting

const labels = {
  cutter_id: messages.cutter.title,
  cut_on: texts.date,
  fabrics: texts.fabric,
  main_fabric_id: texts.mainFabric,
  short_code: texts.shortCode,
  results: texts.results,
  note: messages.purchase.noteShort,
}

export function RecordCuttingPage() {
  return (
    <NewRecordPage
      title={texts.title}
      formName="cutting"
      page={{ to: '/cutting' }}
      listPage={{ to: '/products' }}
      listTitle={messages.product.title}
      roles={cuttingRecorders}
    >
      {(draftId) => <CuttingFormPage draftId={draftId} />}
    </NewRecordPage>
  )
}

function CuttingFormPage({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const findOnlyChoice = useOnlyChoice()
  const [modelId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'cutting', recordId: null }}
      draftId={draftId}
      rules={cuttingRules}
      labels={labels}
      duplicate={{ field: 'cutter_id', message: texts.alreadySaved }}
      load={async () => ({
        cutter_id: await findOnlyChoice('cutters'),
        cut_on: today(),
        fabrics: '[]',
        main_fabric_id: '',
        short_code: '',
        results: '{}',
        note: '',
      })}
      save={(values, draft) =>
        recordCutting(
          client,
          { brand_id: brand.id, product_model_id: modelId },
          values,
          draft,
        )
      }
      onSaved={() =>
        navigate({ to: '/products/$modelId', params: { modelId }, replace: true })
      }
    >
      {(form) => <CuttingFields form={form} />}
    </DraftForm>
  )
}
