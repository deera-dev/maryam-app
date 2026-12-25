import { type ReactNode, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { useDescribedOrder } from './use-described-order'
import { saveWorkOrder } from './work-order-requests'
import {
  type WorkOrderInput,
  type WorkOrderOutput,
  workOrderRules,
} from './work-order-rules'

const texts = messages.workOrder

const labels = {
  cutter_id: messages.cutter.title,
  ordered_on: texts.date,
  main_fabric_id: messages.cutting.mainFabric,
  combination_fabric_ids: texts.combination,
  size_ids: messages.size.title,
  pattern_code: texts.pattern,
  sample: texts.sample,
  change_note: texts.changeNote,
  note: texts.note,
  photo_path: texts.photo,
  short_code: messages.cutting.shortCode,
}

export type WorkOrderFields = UseFormReturn<WorkOrderInput, unknown, WorkOrderOutput>

type WorkOrderFormProps = {
  orderId?: string
  draftId?: string | undefined
  load: () => Promise<WorkOrderInput>
  onSaved: (orderId: string) => unknown
  children: (form: WorkOrderFields, orderId: string) => ReactNode
}

export function WorkOrderForm(props: WorkOrderFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const [newId] = useState(() => crypto.randomUUID())
  const orderId = props.orderId ?? newId
  const describe = useDescribedOrder()

  return (
    <DraftForm
      target={{
        brandId: brand.id,
        formName: 'work_order',
        recordId: props.orderId ?? null,
      }}
      draftId={props.draftId}
      rules={workOrderRules}
      labels={labels}
      describe={describe}
      load={props.load}
      save={(values, draft) =>
        saveWorkOrder(
          client,
          { brand_id: brand.id, work_order_id: orderId },
          values,
          draft,
        )
      }
      onSaved={() => props.onSaved(orderId)}
    >
      {(form) => props.children(form, orderId)}
    </DraftForm>
  )
}
