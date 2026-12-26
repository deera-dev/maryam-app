import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useRef, useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { hasBluetooth } from '@/shared/print/bluetooth'
import { PrintArea } from '@/shared/print/print-area'
import { noShift } from '@/shared/print/print-shifts'
import { receiptBrandQuery } from '@/shared/print/receipt/receipt-brand'
import { type ReceiptLine, receiptColumns } from '@/shared/print/receipt/receipt-lines'
import type { WriteReceipt } from '@/shared/print/receipt/receipt-parts'
import {
  keepReceiptWidth,
  readReceiptWidth,
} from '@/shared/print/receipt/receipt-printer'
import { ReceiptSheet, receiptPaperSize } from '@/shared/print/receipt/receipt-sheet'
import { ReceiptWidthField } from '@/shared/print/receipt/receipt-width-field'
import { useReceiptPrinting } from '@/shared/print/receipt/use-receipt-printing'
import { BackLink, type PageLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

const texts = messages.receipt

type ReceiptViewProps = { number: string; write: WriteReceipt; page: PageLink }

export function ReceiptView({ number, write, page }: ReceiptViewProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const {
    data: shop,
    isError,
    error,
    refetch,
  } = useQuery(receiptBrandQuery(client, brand))
  if (shop) {
    return (
      <Receipt number={number} page={page} write={(columns) => write(shop, columns)} />
    )
  }
  return isError ? <RetryPage error={error} onRetry={() => refetch()} /> : <LoadingPage />
}

type ReceiptProps = {
  number: string
  page: PageLink
  write: (columns: number) => ReceiptLine[]
}

function Receipt({ number, page, write }: ReceiptProps) {
  const area = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(readReceiptWidth)
  const printing = useReceiptPrinting()
  const lines = write(receiptColumns[width])
  return (
    <>
      <div className="print:hidden">
        <ScreenMessage title={texts.title} back={<BackLink {...page}>{number}</BackLink>}>
          <ReceiptWidthField
            width={width}
            onChange={(next) => {
              keepReceiptWidth(next)
              setWidth(next)
            }}
          />
          <div className="flex flex-wrap gap-2">
            {hasBluetooth() ? (
              <Button pending={printing.isPending} onClick={() => printing.mutate(write)}>
                {texts.print}
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => window.print()}>
              {texts.viaDialog}
            </Button>
            <Button asChild variant="outline">
              <Link to="/settings/printing">{messages.printing.open}</Link>
            </Button>
          </div>
          <FormError error={printing.error} />
          <p className="text-muted-foreground">
            {texts.dialogHint.replace('{width}', width)}
          </p>
        </ScreenMessage>
      </div>
      <PrintArea area={area} paper={receiptPaperSize(lines, width)} shift={noShift}>
        <ReceiptSheet
          lines={lines}
          width={width}
          label={texts.of.replace('{number}', number)}
        />
      </PrintArea>
    </>
  )
}
