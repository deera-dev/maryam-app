import { useQuery } from '@tanstack/react-query'
import { messages } from '@/shared/messages'
import { hasBluetooth } from '@/shared/print/bluetooth'
import { directPrinter } from '@/shared/print/printer-choice'
import {
  receiptPrinter,
  useReceiptPrinterReady,
} from '@/shared/print/receipt/receipt-printer'
import { useReceiptConnecting } from '@/shared/print/receipt/use-receipt-printing'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

export function ConnectReceiptPrinter() {
  const isReady = useReceiptPrinterReady()
  const connecting = useReceiptConnecting()
  const isUsed = !directPrinter('receipt') && hasBluetooth() && receiptPrinter.wasChosen()
  const recalling = useQuery({
    queryKey: ['receipt_printer'],
    queryFn: async () => (await receiptPrinter.recall()) !== undefined,
    enabled: isUsed && !isReady,
    staleTime: Number.POSITIVE_INFINITY,
  })
  if (!isUsed || isReady || recalling.isLoading) return null
  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        variant="outline"
        size="sm"
        pending={connecting.isPending}
        onClick={() => connecting.mutate()}
      >
        {messages.receipt.connectNow}
      </Button>
      <FormError error={connecting.error} />
    </div>
  )
}
