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
import { recordAdjustment } from './adjustment-requests'
import { SalaryOnly } from './salary-only'
import { StaffPicker } from './staff-picker'

const texts = messages.salaryAdjustment
const shared = messages.payAdjustment
const highest = 1_000_000_000

const adjustmentRules = z.object({
  staff_id: z.string().min(1, messages.check.choose),
  direction: z.enum(['addition', 'deduction']),
  kind_id: requiredChoice,
  amount: z
    .string()
    .refine((typed) => Number(typed) > 0 && Number(typed) <= highest, shared.checkAmount)
    .transform(Number),
  reason: z.string().trim().min(1, shared.checkReason).max(200, shared.checkReason),
  occurred_on: z.string().refine((day) => day !== '' && day <= today(), shared.checkDay),
})
type AdjustmentInput = z.input<typeof adjustmentRules>
type AdjustmentOutput = z.output<typeof adjustmentRules>

const labels = {
  staff_id: messages.staff.title,
  direction: texts.direction,
  kind_id: messages.payAdjustment.kind,
  amount: shared.amount,
  reason: shared.reason,
  occurred_on: shared.day,
}

export function NewSalaryAdjustmentPage() {
  return (
    <SalaryOnly title={texts.add}>
      <NewRecordPage
        title={texts.add}
        formName="salary_adjustment"
        page={{ to: '/salary-adjustments/new' }}
        listPage={{ to: '/salary-adjustments' }}
        listTitle={texts.title}
        roles={['finance']}
      >
        {(draftId) => <AdjustmentForm draftId={draftId} />}
      </NewRecordPage>
    </SalaryOnly>
  )
}

function AdjustmentForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const { staff = '' }: { staff?: string } = useSearch({ strict: false })

  return (
    <DraftForm<AdjustmentInput, AdjustmentOutput>
      target={{ brandId: brand.id, formName: 'salary_adjustment', recordId: null }}
      draftId={draftId}
      rules={adjustmentRules}
      labels={labels}
      load={async () => ({
        staff_id: staff,
        direction: 'addition',
        kind_id: '',
        amount: '',
        reason: '',
        occurred_on: today(),
      })}
      save={(values, draft) => recordAdjustment(client, brand.id, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/salary-adjustments', replace: true })
      }}
    >
      {({ control, register, setValue, watch, formState: { errors } }) => (
        <>
          <Controller
            control={control}
            name="staff_id"
            render={({ field, fieldState }) => (
              <StaffPicker
                staffId={field.value}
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
                label={shared.amount}
                error={fieldState.error?.message}
                {...field}
              />
            )}
          />
          <FormField
            label={shared.reason}
            hint={texts.reasonHint}
            autoComplete="off"
            error={errors.reason?.message}
            {...register('reason')}
          />
          <FormField
            label={shared.day}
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
