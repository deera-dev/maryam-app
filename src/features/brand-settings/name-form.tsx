import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { requiredText } from '@/shared/form-rules'
import { type NameList, nameLists } from '@/shared/records/name-lists'
import { FormField } from '@/shared/ui/form-field'
import { getName, saveName } from './name-requests'

const nameRules = z.object({ name: requiredText(50) })

type NameFormProps = {
  list: NameList
  nameId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function NameForm({ list, nameId, draftId, onSaved }: NameFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { formName, texts } = nameLists[list]

  return (
    <DraftForm
      target={{ brandId: brand.id, formName, recordId: nameId }}
      draftId={draftId}
      rules={nameRules}
      labels={{ name: texts.name }}
      duplicate={{ field: 'name', message: texts.duplicate }}
      load={async () => ({
        name: (nameId ? await getName(client, list, nameId) : null)?.name ?? '',
      })}
      save={(values, draft) =>
        saveName(
          client,
          { list, brand_id: brand.id, name_id: nameId ?? crypto.randomUUID() },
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
