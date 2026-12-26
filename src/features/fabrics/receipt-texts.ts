import { messages } from '@/shared/messages'

export const receiptLabels = {
  unit: messages.receiveFabric.unit,
  new_fabrics: messages.receiveFabric.fabric,
  new_colors: messages.color.title,
}

export const receiptDuplicates = (alreadySaved: string) => [
  {
    field: 'new_fabrics' as const,
    message: messages.fabric.duplicateShortCode,
    constraint: 'fabrics_short_code_key',
  },
  {
    field: 'new_fabrics' as const,
    message: messages.fabric.duplicateVendorCode,
    constraint: 'fabrics_vendor_code_key',
  },
  {
    field: 'rows' as const,
    message: messages.fabric.duplicateColor,
    constraint: 'fabric_colorways_code_key',
  },
  { field: 'rows' as const, message: alreadySaved },
]
