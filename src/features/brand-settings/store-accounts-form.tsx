import { useQuery, useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { SelectField } from '@/shared/ui/select-field'
import { getStoreAccounts, listBankAccounts, saveStoreAccounts } from './master-requests'

const texts = messages.storeAccounts

const storeAccountRules = z.object({
  transfer_account_id: z.string(),
  qris_account_id: z.string(),
})

export function StoreAccountsForm({ locationId }: { locationId: string }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const banks = useQuery({
    queryKey: ['cash_accounts', 'banks', brand.id],
    queryFn: () => listBankAccounts(client, brand.id),
  })
  const choices = [
    { value: '', label: texts.notSet },
    ...(banks.data ?? []).map(({ id, name }) => ({ value: id, label: name })),
  ]

  return (
    <div className="flex flex-col gap-5">
      <p>{texts.about}</p>
      <DraftForm
        target={{ brandId: brand.id, formName: 'store_accounts', recordId: locationId }}
        rules={storeAccountRules}
        labels={{ transfer_account_id: texts.transfer, qris_account_id: texts.qris }}
        load={async () => {
          const chosen = await getStoreAccounts(client, locationId)
          return {
            transfer_account_id: chosen?.transfer_account_id ?? '',
            qris_account_id: chosen?.qris_account_id ?? '',
          }
        }}
        save={(values, draft) => saveStoreAccounts(client, locationId, values, draft)}
        onSaved={() => refreshRecords(queryClient)}
      >
        {({ register }) => (
          <>
            <SelectField
              key={`transfer-${banks.dataUpdatedAt}`}
              label={texts.transfer}
              choices={choices}
              {...register('transfer_account_id')}
            />
            <SelectField
              key={`qris-${banks.dataUpdatedAt}`}
              label={texts.qris}
              choices={choices}
              {...register('qris_account_id')}
            />
          </>
        )}
      </DraftForm>
    </div>
  )
}
