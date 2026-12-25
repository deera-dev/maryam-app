import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { requiredText } from '@/shared/form-rules'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { getRejectReason, saveRejectReason } from './reason-requests'

const texts = messages.rejectReason

const reasonRules = z.object({
  name: requiredText(60),
  cause: z.enum(['sewing', 'other']),
})

type ReasonFormProps = {
  reasonId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function ReasonForm({ reasonId, draftId, onSaved }: ReasonFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  async function load(): Promise<z.input<typeof reasonRules>> {
    const reason = reasonId ? await getRejectReason(client, reasonId) : null
    return {
      name: reason?.name ?? '',
      cause: reason && !reason.is_sewing_fault ? 'other' : 'sewing',
    }
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'reject_reason', recordId: reasonId }}
      draftId={draftId}
      rules={reasonRules}
      labels={{ name: texts.name, cause: texts.cause }}
      describe={{ cause: (cause) => texts.causes[cause as keyof typeof texts.causes] }}
      duplicate={{ field: 'name', message: texts.duplicate }}
      load={load}
      save={(values, draft) =>
        saveRejectReason(
          client,
          { brand_id: brand.id, reject_reason_id: reasonId ?? crypto.randomUUID() },
          values,
          draft,
        )
      }
      onSaved={onSaved}
    >
      {({ register, formState: { errors } }) => (
        <>
          <FormField
            label={texts.name}
            autoComplete="off"
            error={errors.name?.message}
            {...register('name')}
          />
          <SwitchField
            label={texts.cause}
            choices={toOptions(texts.causes)}
            {...register('cause')}
          />
          <p className="text-muted-foreground">{texts.causeHint}</p>
        </>
      )}
    </DraftForm>
  )
}
