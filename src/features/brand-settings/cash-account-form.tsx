import { useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { requiredText } from '@/shared/form-rules'
import { toOptions } from '@/shared/list/to-options'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import {
  getCashAccount,
  loadDrawerStores,
  saveCashAccount,
} from './cash-account-requests'

const texts = messages.cashAccount
const kinds = ['cash_drawer', 'bank_account'] as const

const cashAccountRules = z.object({
  name: requiredText(100),
  kind: z.string().pipe(z.enum(kinds)),
  location_id: z.string(),
})

type CashAccountFormProps = {
  cashAccountId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function CashAccountForm({
  cashAccountId,
  draftId,
  onSaved,
}: CashAccountFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const stores = useQuery({
    queryKey: ['locations', 'drawer-stores', brand.id],
    queryFn: () => loadDrawerStores(client, brand.id),
  })
  const storeChoices = [
    { value: '', label: texts.noStore },
    ...(stores.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
  ]

  async function load(): Promise<z.input<typeof cashAccountRules>> {
    const account = cashAccountId ? await getCashAccount(client, cashAccountId) : null
    return {
      name: account?.name ?? '',
      kind: account?.kind ?? kinds[0],
      location_id: account?.location_id ?? '',
    }
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'cash_account', recordId: cashAccountId }}
      draftId={draftId}
      rules={cashAccountRules}
      labels={{ name: texts.name, kind: texts.kind, location_id: texts.store }}
      duplicate={{ field: 'name', message: texts.duplicate }}
      load={load}
      save={(values, draft) =>
        saveCashAccount(
          client,
          { brand_id: brand.id, cash_account_id: cashAccountId ?? crypto.randomUUID() },
          values,
          draft,
        )
      }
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
          <SelectField
            label={texts.kind}
            choices={toOptions(texts.kinds)}
            {...register('kind')}
          />
          {watch('kind') === 'cash_drawer' ? (
            <SelectField
              key={stores.dataUpdatedAt}
              label={texts.store}
              choices={storeChoices}
              {...register('location_id')}
            />
          ) : null}
        </>
      )}
    </DraftForm>
  )
}
