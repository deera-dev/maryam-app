import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { useOnlyChoice } from '@/shared/records/use-choices'
import type { WorkOrder } from '@/shared/work-orders/work-order-queries'
import { CuttingFields } from './cutting-fields'
import { recordCutting } from './cutting-requests'
import { type CuttingInput, cuttingRules } from './cutting-rules'
import type { UsedFabric } from './used-fabrics'

const texts = messages.cutting

export const cuttingLabels = {
  cutter_id: messages.cutter.title,
  cut_on: texts.date,
  fabrics: texts.fabric,
  main_fabric_id: texts.mainFabric,
  short_code: texts.shortCode,
  results: texts.results,
  spreads: messages.cuttingWage.fieldShort,
  own_rate: messages.cuttingWage.ownRateShort,
  note: messages.purchase.noteShort,
  reason: messages.void.reason,
}

function startCut(order: WorkOrder | undefined, cutterId: string): CuttingInput {
  const fabricIds = order
    ? [order.main_fabric_id, ...order.combinations.map(({ id }) => id)]
    : []
  const fabrics = fabricIds.map(
    (fabric_id): UsedFabric => ({ fabric_id, unit: 'yard', colorways: {} }),
  )
  return {
    cutter_id: cutterId,
    cut_on: today(),
    fabrics: JSON.stringify(fabrics),
    main_fabric_id: order?.main_fabric_id ?? '',
    short_code: '',
    results: '{}',
    spreads: '',
    own_rate: '',
    note: '',
    reason: '',
  }
}

type CuttingFormProps = { draftId?: string | undefined; order?: WorkOrder }

export function CuttingForm({ draftId, order }: CuttingFormProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const findOnlyChoice = useOnlyChoice()
  const [modelId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{
        brandId: brand.id,
        formName: order ? 'ordered_cutting' : 'cutting',
        recordId: order?.id ?? null,
      }}
      draftId={draftId}
      rules={cuttingRules}
      labels={cuttingLabels}
      duplicate={{
        field: order ? 'cut_on' : 'cutter_id',
        message: texts.alreadySaved,
      }}
      load={async () =>
        startCut(order, order?.cutter_id ?? (await findOnlyChoice('cutters')))
      }
      save={(values, draft) =>
        recordCutting(
          client,
          {
            brand_id: brand.id,
            product_model_id: modelId,
            ...(order ? { work_order_id: order.id } : {}),
          },
          values,
          draft,
        )
      }
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({
          to: '/products/$modelId',
          params: { modelId },
          replace: true,
        })
      }}
    >
      {(form) => (
        <CuttingFields
          form={form}
          known={order && { sizeIds: order.sizes.map(({ id }) => id) }}
        />
      )}
    </DraftForm>
  )
}
