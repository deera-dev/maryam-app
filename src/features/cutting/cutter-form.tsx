import type { UseFormReturn } from 'react-hook-form'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { requiredText } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { CutterAccount } from './cutter-account'
import { getCutter, saveCutter, suggestInitials } from './cutter-requests'

const texts = messages.cutter

const cutterRules = z.object({
  name: requiredText(100),
  initials: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{1,2}$/, texts.checkInitials),
})

const duplicates = [
  {
    field: 'initials' as const,
    message: texts.duplicateInitials,
    constraint: 'cutters_initials_key',
  },
  { field: 'name' as const, message: texts.duplicate },
]

type CutterValues = z.input<typeof cutterRules>
type CutterFormProps = {
  cutterId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function CutterForm({ cutterId, draftId, onSaved }: CutterFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'cutter', recordId: cutterId }}
      draftId={draftId}
      rules={cutterRules}
      labels={{ name: texts.name, initials: texts.initials }}
      duplicate={duplicates}
      load={async () => {
        const cutter = cutterId ? await getCutter(client, cutterId) : null
        return { name: cutter?.name ?? '', initials: cutter?.initials ?? '' }
      }}
      save={(values, draft) =>
        saveCutter(
          client,
          { brand_id: brand.id, cutter_id: cutterId ?? crypto.randomUUID() },
          values,
          draft,
        )
      }
      onSaved={onSaved}
    >
      {(form) => (
        <>
          <CutterFields form={form} />
          {cutterId ? <CutterAccount cutterId={cutterId} /> : null}
        </>
      )}
    </DraftForm>
  )
}

function CutterFields(props: { form: UseFormReturn<CutterValues, unknown, unknown> }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { register, getValues, setValue, formState } = props.form
  const { errors } = formState

  async function fillInitials() {
    if (getValues('initials')) return
    const initials = await suggestInitials(client, brand.id, getValues('name')).catch(
      () => null,
    )
    if (initials && !getValues('initials')) setValue('initials', initials)
  }

  return (
    <>
      <FormField
        label={texts.name}
        autoComplete="off"
        error={errors.name?.message}
        {...register('name', { onBlur: fillInitials })}
      />
      <FormField
        label={texts.initials}
        hint={texts.initialsHint}
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={2}
        className="uppercase"
        error={errors.initials?.message}
        {...register('initials')}
      />
    </>
  )
}
