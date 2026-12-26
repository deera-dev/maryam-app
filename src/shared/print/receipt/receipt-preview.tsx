import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { FormError } from '@/shared/ui/form-error'
import { receiptBrandQuery } from './receipt-brand'
import { receiptColumns } from './receipt-lines'
import type { WriteReceipt } from './receipt-parts'
import { readReceiptWidth } from './receipt-printer'
import { ReceiptSheet } from './receipt-sheet'

type ReceiptPreviewProps = { label: string; write: WriteReceipt }

export function ReceiptPreview({ label, write }: ReceiptPreviewProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { data: shop, error } = useQuery(receiptBrandQuery(client, brand))
  const width = readReceiptWidth()
  if (!shop) return <FormError error={error} />
  return (
    <div className="flex w-full overflow-x-auto rounded-card bg-wash py-4">
      <div className="mx-auto">
        <ReceiptSheet
          label={label}
          width={width}
          lines={write(shop, receiptColumns[width])}
        />
      </div>
    </div>
  )
}
