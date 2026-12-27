import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { requiredText } from '@/shared/form-rules'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { useKeepAdded } from '@/shared/records/added-record'
import { FormField } from '@/shared/ui/form-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { type getCategory, saveCategory } from './category-requests'

const texts = messages.cashCategory
const { money_out, money_in } = texts.kinds

const categoryRules = z
  .object({
    name: requiredText(50),
    kind: z.enum(['money_out', 'money_in', 'internal']),
    expense: z.enum(['yes', 'no']),
  })
  .transform(({ expense, ...values }) => ({
    ...values,
    is_business_expense: values.kind === 'money_out' && expense === 'yes',
  }))

type CategoryInput = z.input<typeof categoryRules>

type CategoryFormProps = {
  category: Awaited<ReturnType<typeof getCategory>>
  draftId?: string | undefined
  onSaved: () => unknown
}

export function CategoryForm({ category, draftId, onSaved }: CategoryFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const keepAdded = useKeepAdded()
  const isAutomatic = category?.is_automatic ?? false

  return (
    <DraftForm<CategoryInput, z.output<typeof categoryRules>>
      target={{
        brandId: brand.id,
        formName: 'cash_category',
        recordId: category?.id ?? null,
      }}
      draftId={draftId}
      rules={categoryRules}
      labels={{ name: texts.name, kind: texts.kind, expense: texts.expense }}
      describe={{
        kind: (kind) => texts.kinds[kind as keyof typeof texts.kinds],
        expense: (value) => texts.expenses[value as keyof typeof texts.expenses],
      }}
      duplicate={{ field: 'name', message: texts.duplicate }}
      load={async () => ({
        name: category?.name ?? '',
        kind: category?.kind ?? 'money_out',
        expense: !category || category.is_business_expense ? 'yes' : 'no',
      })}
      save={async (values, draft) => {
        const cash_category_id = category?.id ?? crypto.randomUUID()
        await saveCategory(
          client,
          { brand_id: brand.id, cash_category_id },
          values,
          draft,
        )
        keepAdded(values.kind, cash_category_id)
      }}
      onSaved={onSaved}
    >
      {({ register, watch, formState: { errors } }) => (
        <>
          <FormField
            label={texts.name}
            autoComplete="off"
            error={errors.name?.message}
            {...register('name')}
          />
          {category ? null : (
            <SwitchField
              label={texts.kind}
              choices={toOptions({ money_out, money_in })}
              {...register('kind')}
            />
          )}
          {isAutomatic ? <p>{texts.automaticHint}</p> : null}
          {watch('kind') === 'money_out' && !isAutomatic ? (
            <>
              <SwitchField
                label={texts.expense}
                choices={toOptions(texts.expenses)}
                {...register('expense')}
              />
              <p className="px-5 text-muted-foreground">{texts.expenseHint}</p>
            </>
          ) : null}
        </>
      )}
    </DraftForm>
  )
}
