import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { getLocation, saveLocation } from './master-requests'

const texts = messages.location
const kinds = ['store', 'fabric_warehouse', 'finished_goods_warehouse'] as const
const kindChoices = kinds.map((value) => ({ value, label: texts.kinds[value] }))

const locationRules = z.object({
  name: z
    .string()
    .trim()
    .min(1, messages.check.required)
    .max(100, messages.check.tooLong),
  kind: z.string().pipe(z.enum(kinds)),
  address: z.string().trim(),
})

type LocationFormProps = {
  locationId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function LocationForm({ locationId, draftId, onSaved }: LocationFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  async function load(): Promise<z.input<typeof locationRules>> {
    const location = locationId ? await getLocation(client, locationId) : null
    return {
      name: location?.name ?? '',
      kind: location?.kind ?? kinds[0],
      address: location?.address ?? '',
    }
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'location', recordId: locationId }}
      draftId={draftId}
      rules={locationRules}
      labels={{ name: texts.name, kind: texts.kind, address: texts.address }}
      duplicate={{ field: 'name', message: texts.duplicate }}
      load={load}
      save={(values, draft) =>
        saveLocation(
          client,
          { brand_id: brand.id, location_id: locationId ?? crypto.randomUUID() },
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
          <SelectField label={texts.kind} choices={kindChoices} {...register('kind')} />
          <TextAreaField label={texts.address} {...register('address')} />
        </>
      )}
    </DraftForm>
  )
}
