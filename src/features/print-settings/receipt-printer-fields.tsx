import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { directPrinter, isComputer, keepPrinter } from '@/shared/print/printer-choice'
import { receiptBrandQuery } from '@/shared/print/receipt/receipt-brand'
import { ReceiptPreview } from '@/shared/print/receipt/receipt-preview'
import {
  keepReceiptWidth,
  readReceiptWidth,
  useReceiptPrinterReady,
} from '@/shared/print/receipt/receipt-printer'
import { ReceiptWidthField } from '@/shared/print/receipt/receipt-width-field'
import { writeSampleReceipt } from '@/shared/print/receipt/sample-receipt'
import { useReceiptPrinting } from '@/shared/print/receipt/use-receipt-printing'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { BluetoothReceiptField } from './bluetooth-receipt-field'
import { ComputerReceiptField } from './computer-receipt-field'

const texts = messages.receipt

export function ReceiptPrinterFields() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { data: shop } = useQuery(receiptBrandQuery(client, brand))
  const [width, setWidth] = useState(readReceiptWidth)
  const [printer, setPrinter] = useState(() => directPrinter('receipt') ?? '')
  const isConnected = useReceiptPrinterReady()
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
      {isComputer() ? (
        <ComputerReceiptField
          printer={printer}
          onChange={(next) => setPrinter(keepPrinter('receipt', next).receipt ?? '')}
        />
      ) : null}
      {printer ? null : <BluetoothReceiptField />}
      {printer || isConnected ? (
        <>
          <Button
            disabled={!shop}
            pending={printing.isPending}
            onClick={() =>
              shop && printing.mutate((columns) => writeSampleReceipt(shop, columns))
            }
          >
            {texts.printTest}
          </Button>
          <p className="text-muted-foreground">{texts.testRule}</p>
          <FormError error={printing.error} />
        </>
      ) : null}
      <div className="flex w-full flex-col gap-3">
        <h3 className="font-semibold">{texts.preview}</h3>
        <p>{texts.previewBody}</p>
        <ReceiptPreview key={width} label={texts.preview} write={writeSampleReceipt} />
      </div>
    </section>
  )
}
