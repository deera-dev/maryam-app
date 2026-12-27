import { useId } from 'react'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { useRegions } from '@/shared/customers/use-regions'
import { DraftForm } from '@/shared/drafts/draft-form'
import { optionalPhone, requiredText } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { useKeepAdded } from '@/shared/records/added-record'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { getReseller, saveReseller } from './reseller-requests'

const texts = messages.reseller

const resellerRules = z.object({
  name: requiredText(100),
  region: requiredText(60),
  phone: optionalPhone,
  address: z.string().trim().max(500, messages.check.tooLong),
})

type ResellerFormProps = {
  resellerId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function ResellerForm({ resellerId, draftId, onSaved }: ResellerFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const keepAdded = useKeepAdded()
  const regions = useRegions()
  const regionList = useId()

  async function load(): Promise<z.input<typeof resellerRules>> {
    const reseller = resellerId ? await getReseller(client, resellerId) : null
    return {
      name: reseller?.name ?? '',
      region: reseller?.region ?? '',
      phone: reseller?.phone ?? '',
      address: reseller?.address ?? '',
    }
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'reseller', recordId: resellerId }}
      draftId={draftId}
      rules={resellerRules}
      labels={{
        name: texts.name,
        region: texts.region,
        phone: texts.phone,
        address: texts.address,
      }}
      duplicate={[
        {
          field: 'phone',
          message: messages.customer.duplicate,
          constraint: 'customers_brand_id_phone_key',
        },
        { field: 'name', message: texts.duplicate },
      ]}
      load={load}
      save={async (values, draft) => {
        const reseller_id = resellerId ?? crypto.randomUUID()
        await saveReseller(client, { brand_id: brand.id, reseller_id, ...values }, draft)
        keepAdded('reseller', reseller_id)
      }}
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
          <FormField
            label={texts.region}
            hint={texts.regionHint}
            autoComplete="off"
            list={regionList}
            error={errors.region?.message}
            {...register('region')}
          />
          <datalist id={regionList}>
            {regions.map(({ value }) => (
              <option key={value} value={value} />
            ))}
          </datalist>
          <FormField
            label={texts.phone}
            hint={messages.order.optional}
            type="tel"
            autoComplete="off"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <TextAreaField
            label={texts.address}
            hint={messages.order.optional}
            error={errors.address?.message}
            {...register('address')}
          />
        </>
      )}
    </DraftForm>
  )
}
