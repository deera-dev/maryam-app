import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { hasBluetooth } from '@/shared/print/bluetooth'
import { receiptBrandQuery } from '@/shared/print/receipt/receipt-brand'
import { ReceiptPreview } from '@/shared/print/receipt/receipt-preview'
import {
  keepReceiptWidth,
  readReceiptWidth,
  useReceiptPrinterReady,
} from '@/shared/print/receipt/receipt-printer'
import { ReceiptWidthField } from '@/shared/print/receipt/receipt-width-field'
import { writeSampleReceipt } from '@/shared/print/receipt/sample-receipt'
import {
  useReceiptConnecting,
  useReceiptPrinting,
} from '@/shared/print/receipt/use-receipt-printing'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

const texts = messages.receipt

export function ReceiptPrinterFields() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { data: shop } = useQuery(receiptBrandQuery(client, brand))
  const [width, setWidth] = useState(readReceiptWidth)
  const isReady = useReceiptPrinterReady()
  const connecting = useReceiptConnecting()
  const printing = useReceiptPrinting()

  return (
    <section
      className="flex max-w-xl flex-col items-start gap-5"
      aria-label={texts.printer}
    >
      <div className="flex flex-col gap-1">
        <h2 className="title text-2xl">{texts.printer}</h2>
        <p>{texts.about}</p>
      </div>
      <ReceiptWidthField
        width={width}
        onChange={(next) => {
          keepReceiptWidth(next)
          setWidth(next)
        }}
      />
      {hasBluetooth() ? (
        <>
          <p role="status">{isReady ? texts.connected : texts.notConnected}</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={isReady ? 'outline' : 'default'}
              pending={connecting.isPending}
              onClick={() => connecting.mutate()}
            >
              {isReady ? texts.change : texts.connect}
            </Button>
            {isReady ? (
              <Button
                disabled={!shop}
                pending={printing.isPending}
                onClick={() =>
                  shop && printing.mutate((columns) => writeSampleReceipt(shop, columns))
                }
              >
                {texts.printTest}
              </Button>
            ) : null}
          </div>
          {isReady ? <p className="text-muted-foreground">{texts.testRule}</p> : null}
          <FormError error={connecting.error ?? printing.error} />
        </>
      ) : (
        <p>{messages.error.noBluetooth}</p>
      )}
      <div className="flex w-full flex-col gap-3">
        <h3 className="font-semibold">{texts.preview}</h3>
        <p>{texts.previewBody}</p>
        <ReceiptPreview key={width} label={texts.preview} write={writeSampleReceipt} />
      </div>
    </section>
  )
}
