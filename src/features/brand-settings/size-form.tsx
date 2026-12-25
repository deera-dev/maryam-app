import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { getSize, saveSize } from './master-requests'

const texts = messages.size

const sizeRules = z.object({
  name: z.string().trim().min(1, messages.check.required).max(50, messages.check.tooLong),
})

type SizeFormProps = {
  sizeId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function SizeForm({ sizeId, draftId, onSaved }: SizeFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'size', recordId: sizeId }}
      draftId={draftId}
      rules={sizeRules}
      labels={{ name: texts.name }}
      duplicate={{ field: 'name', message: texts.duplicate }}
      load={async () => ({
        name: (sizeId ? await getSize(client, sizeId) : null)?.name ?? '',
      })}
      save={(values, draft) =>
        saveSize(
          client,
          { brand_id: brand.id, size_id: sizeId ?? crypto.randomUUID() },
          values,
          draft,
        )
      }
      onSaved={onSaved}
    >
      {({ register, formState: { errors } }) => (
        <FormField
          label={texts.name}
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
      )}
    </DraftForm>
  )
}
