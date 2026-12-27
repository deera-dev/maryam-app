import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { optionalPhone, requiredText } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { useKeepAdded } from '@/shared/records/added-record'
import { FormField } from '@/shared/ui/form-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { getSupplier, saveSupplier } from './supplier-requests'

const texts = messages.supplier

const supplierRules = z.object({
  name: requiredText(100),
  phone: optionalPhone,
  address: z.string().trim().max(500, messages.check.tooLong),
})

type SupplierFormProps = {
  supplierId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function SupplierForm({ supplierId, draftId, onSaved }: SupplierFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const keepAdded = useKeepAdded()

  async function load(): Promise<z.input<typeof supplierRules>> {
    const supplier = supplierId ? await getSupplier(client, supplierId) : null
    return {
      name: supplier?.name ?? '',
      phone: supplier?.phone ?? '',
      address: supplier?.address ?? '',
    }
  }

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'supplier', recordId: supplierId }}
      draftId={draftId}
      rules={supplierRules}
      labels={{ name: texts.name, phone: texts.phone, address: texts.address }}
      duplicate={{ field: 'name', message: texts.duplicate }}
      load={load}
      save={async (values, draft) => {
        const supplier_id = supplierId ?? crypto.randomUUID()
        await saveSupplier(client, { brand_id: brand.id, supplier_id }, values, draft)
        keepAdded('supplier', supplier_id)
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
            label={texts.phone}
            type="tel"
            autoComplete="off"
            error={errors.phone?.message}
            {...register('phone')}
          />
          <TextAreaField
            label={texts.address}
            error={errors.address?.message}
            {...register('address')}
          />
        </>
      )}
    </DraftForm>
  )
}
