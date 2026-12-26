import { messages } from '@/shared/messages'
import { SwitchField } from '@/shared/ui/switch-field'
import { type ReceiptWidth, receiptWidths } from './receipt-lines'

type ReceiptWidthFieldProps = {
  width: ReceiptWidth
  onChange: (width: ReceiptWidth) => void
}

export function ReceiptWidthField({ width, onChange }: ReceiptWidthFieldProps) {
  return (
    <div className="w-full max-w-xs">
      <SwitchField
        label={messages.receipt.width}
        name="receipt-width"
        choices={receiptWidths.map((value) => ({
          value,
          label: messages.receipt.widths[value],
        }))}
        chosen={width}
        onChange={({ target }) => onChange(target.value as ReceiptWidth)}
      />
    </div>
  )
}
