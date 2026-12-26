import { messages } from '@/shared/messages'
import { hasBluetooth } from '@/shared/print/bluetooth'
import { useReceiptPrinterReady } from '@/shared/print/receipt/receipt-printer'
import { useReceiptConnecting } from '@/shared/print/receipt/use-receipt-printing'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

const texts = messages.receipt

export function BluetoothReceiptField() {
  const isReady = useReceiptPrinterReady()
  const connecting = useReceiptConnecting()
  return (
    <section
      className="flex w-full flex-col items-start gap-3"
      aria-label={texts.bluetooth}
    >
      <h3 className="font-semibold">{texts.bluetooth}</h3>
      {hasBluetooth() ? (
        <>
          <p>{texts.bluetoothAbout}</p>
          <p role="status">{isReady ? texts.connected : texts.notConnected}</p>
          <Button
            variant={isReady ? 'outline' : 'default'}
            pending={connecting.isPending}
            onClick={() => connecting.mutate()}
          >
            {isReady ? texts.change : texts.connect}
          </Button>
          <FormError error={connecting.error} />
        </>
      ) : (
        <p>{messages.error.noBluetooth}</p>
      )}
    </section>
  )
}
