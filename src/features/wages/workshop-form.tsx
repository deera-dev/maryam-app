import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { optionalPhone, requiredText, workerCode } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { getWorkshop, saveWorkshop } from './workshop-requests'

const texts = messages.workshop

const workshopRules = z.object({
  code: workerCode,
  name: requiredText(100),
  phone: optionalPhone,
  note: z.string().trim().max(500, messages.check.tooLong),
})

type WorkshopFormProps = {
  workshopId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function WorkshopForm({ workshopId, draftId, onSaved }: WorkshopFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  async function load(): Promise<z.input<typeof workshopRules>> {
    const workshop = workshopId ? await getWorkshop(client, workshopId) : null
    return {
      code: workshop?.code ?? '',
      name: workshop?.name ?? '',
      phone: workshop?.phone ?? '',
      note: workshop?.note ?? '',
    }
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'sewing_workshop', recordId: workshopId }}
      draftId={draftId}
      rules={workshopRules}
      labels={{
        code: texts.code,
        name: texts.name,
        phone: texts.phone,
        note: texts.noteShort,
      }}
      duplicate={{ field: 'code', message: texts.duplicate }}
      load={load}
      save={(values, draft) =>
        saveWorkshop(
          client,
          {
            brand_id: brand.id,
            sewing_workshop_id: workshopId ?? crypto.randomUUID(),
          },
          values,
          draft,
        )
      }
      onSaved={onSaved}
    >
      {({ register, formState: { errors } }) => (
        <>
          <FormField
            label={texts.code}
            autoCapitalize="characters"
            autoComplete="off"
            className="uppercase"
            error={errors.code?.message}
            {...register('code')}
          />
          <FormField
            label={texts.name}
            autoComplete="off"
            error={errors.name?.message}
            {...register('name')}
          />
          <FormField
            label={texts.phone}
            type="tel"
            autoComplete="off"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <TextAreaField
            label={texts.note}
            error={errors.note?.message}
            {...register('note')}
          />
        </>
      )}
    </DraftForm>
  )
}
