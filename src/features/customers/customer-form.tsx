import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { getCustomer } from '@/shared/customers/customer-requests'
import { DraftForm } from '@/shared/drafts/draft-form'
import { optionalPhone, requiredText } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { saveCustomer } from './customer-requests'

const texts = messages.customer

const customerRules = z.object({
  name: requiredText(100),
  phone: optionalPhone,
  address: z.string().trim().max(500, messages.check.tooLong),
})

type CustomerFormProps = {
  customerId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function CustomerForm({ customerId, draftId, onSaved }: CustomerFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  async function load(): Promise<z.input<typeof customerRules>> {
    const customer = customerId ? await getCustomer(client, customerId) : null
    return {
      name: customer?.name ?? '',
      phone: customer?.phone ?? '',
      address: customer?.address ?? '',
    }
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'customer', recordId: customerId }}
      draftId={draftId}
      rules={customerRules}
      labels={{ name: texts.name, phone: texts.phone, address: texts.address }}
      duplicate={{ field: 'phone', message: texts.duplicate }}
      load={load}
      save={(values, draft) =>
        saveCustomer(
          client,
          {
            brand_id: brand.id,
            customer_id: customerId ?? crypto.randomUUID(),
            ...values,
          },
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
          <FormField
            label={texts.phone}
            hint={texts.phoneHint}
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
