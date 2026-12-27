import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import type { UseFormReturn } from 'react-hook-form'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { useAddedRecord } from '@/shared/records/added-record'
import { ChoiceField } from '@/shared/records/choice-field'
import { Button } from '@/shared/ui/button'
import type { PurchaseInput } from './purchase-rules'
import { supplierRoles } from './supplier-roles'

export function SupplierField<Values extends PurchaseInput, Output>(props: {
  form: UseFormReturn<Values, unknown, Output>
}) {
  const { brand } = useCurrentStaff()
  const { control, setValue } = props.form as unknown as UseFormReturn<PurchaseInput>
  useAddedRecord('supplier', (id) => setValue('supplier_id', id, { shouldDirty: true }))

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <ChoiceField
        table="suppliers"
        label={messages.purchase.supplier}
        control={control}
        name="supplier_id"
      />
      {holdsRole(brand, supplierRoles) ? (
        <Button asChild variant="outline" size="sm" className="self-start">
          <Link to="/suppliers/new" state={{ comesBack: true }}>
            <Plus aria-hidden className="size-5" />
            {messages.supplier.add}
          </Link>
        </Button>
      ) : null}
    </div>
  )
}
