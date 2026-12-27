import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Controller } from 'react-hook-form'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { AdjustmentKindField } from '@/shared/adjustments/adjustment-kind-field'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { FormField } from '@/shared/ui/form-field'
import { MoneyField } from '@/shared/ui/money-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { WorkerPicker } from '@/shared/workers/worker-picker'
import { recordAdjustment } from './adjustment-requests'
import { adjustmentStaff } from './adjustment-roles'

const texts = messages.payAdjustment
const highest = 1_000_000_000

const adjustmentRules = z.object({
  worker_id: z.string().min(1, messages.workerPicker.check),
  direction: z.enum(['addition', 'deduction']),
  kind_id: requiredChoice,
  amount: z
    .string()
    .refine((typed) => Number(typed) > 0 && Number(typed) <= highest, texts.checkAmount)
    .transform(Number),
  reason: z.string().trim().min(1, texts.checkReason).max(200, texts.checkReason),
  occurred_on: z.string().refine((day) => day !== '' && day <= today(), texts.checkDay),
})

const labels = {
  worker_id: messages.workerPicker.label,
  direction: texts.direction,
  kind_id: messages.payAdjustment.kind,
  amount: texts.amount,
  reason: texts.reason,
  occurred_on: texts.day,
}

export function NewAdjustmentPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="pay_adjustment"
      page={{ to: '/pay-adjustments/new' }}
      listPage={{ to: '/pay-adjustments' }}
      listTitle={texts.title}
      roles={adjustmentStaff}
    >
      {(draftId) => <AdjustmentForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function AdjustmentForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const { worker = '' }: { worker?: string } = useSearch({ strict: false })

  return (
    <DraftForm<z.input<typeof adjustmentRules>, z.output<typeof adjustmentRules>>
      target={{ brandId: brand.id, formName: 'pay_adjustment', recordId: null }}
      draftId={draftId}
      rules={adjustmentRules}
      labels={labels}
      load={async () => ({
        worker_id: worker,
        direction: 'addition',
        kind_id: '',
        amount: '',
        reason: '',
        occurred_on: today(),
      })}
      save={(values, draft) => recordAdjustment(client, brand.id, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/pay-adjustments', replace: true })
      }}
    >
      {({ control, register, setValue, watch, formState: { errors } }) => (
        <>
          <Controller
            control={control}
            name="worker_id"
            render={({ field, fieldState }) => (
              <WorkerPicker
                workerId={field.value}
                error={fieldState.error?.message}
                onPick={field.onChange}
              />
            )}
          />
          <SwitchField
            label={texts.direction}
            choices={toOptions(texts.directions)}
            {...register('direction', { onChange: () => setValue('kind_id', '') })}
          />
          <Controller
            control={control}
            name="kind_id"
            render={({ field, fieldState }) => (
              <AdjustmentKindField
                direction={watch('direction')}
                error={fieldState.error?.message}
                {...field}
              />
            )}
          />
          <Controller
            control={control}
            name="amount"
            render={({ field, fieldState }) => (
              <MoneyField
                label={texts.amount}
                error={fieldState.error?.message}
                {...field}
              />
            )}
          />
          <FormField
            label={texts.reason}
            hint={texts.reasonHint}
            autoComplete="off"
            error={errors.reason?.message}
            {...register('reason')}
          />
          <FormField
            label={texts.day}
            type="date"
            max={today()}
            error={errors.occurred_on?.message}
            {...register('occurred_on')}
          />
        </>
      )}
    </DraftForm>
  )
}
