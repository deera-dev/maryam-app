import { messages } from '@/shared/messages'
import { directPrinter } from '@/shared/print/printer-choice'
import { printsReceiptsAlone } from '@/shared/print/receipt/receipt-printer'
import { thermalPrinter } from '@/shared/print/thermal-printer'
import { useChoosing, useRecalledPrinter } from '@/shared/print/use-thermal-printer'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

export function ConnectReceiptPrinter() {
  const { isReady, isLoading } = useRecalledPrinter()
  const choosing = useChoosing(thermalPrinter.chooseAgain)
  const isUsed = !directPrinter('receipt') && printsReceiptsAlone()
  if (!isUsed || isReady || isLoading) return null
  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        variant="outline"
        size="sm"
        pending={choosing.isPending}
        onClick={() => choosing.mutate()}
      >
        {messages.receipt.connectNow}
      </Button>
      <FormError error={choosing.error} />
    </div>
  )
}
