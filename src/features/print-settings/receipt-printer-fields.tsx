import { useState } from 'react'
import { messages } from '@/shared/messages'
import { hasBluetooth } from '@/shared/print/bluetooth'
import {
  centeredLines,
  pairLines,
  ruleLine,
  startLines,
} from '@/shared/print/receipt/receipt-lines'
import {
  keepReceiptWidth,
  readReceiptWidth,
  useReceiptPrinterReady,
} from '@/shared/print/receipt/receipt-printer'
import { ReceiptWidthField } from '@/shared/print/receipt/receipt-width-field'
import {
  useReceiptConnecting,
  useReceiptPrinting,
} from '@/shared/print/receipt/use-receipt-printing'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

const texts = messages.receipt

const writeTest = (columns: number) => [
  ...centeredLines(texts.test, columns).map((line) => ({ ...line, isStrong: true })),
  ruleLine(columns),
  ...pairLines(texts.testLeft, texts.testRight, columns),
  ...startLines(texts.testRule, columns),
]

export function ReceiptPrinterFields() {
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
                pending={printing.isPending}
                onClick={() => printing.mutate(writeTest)}
              >
                {texts.printTest}
              </Button>
            ) : null}
          </div>
          <FormError error={connecting.error ?? printing.error} />
        </>
      ) : (
        <p>{messages.error.noBluetooth}</p>
      )}
    </section>
  )
}
