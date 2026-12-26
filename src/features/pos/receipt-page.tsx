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
import { receiptColumns } from '@/shared/print/receipt/receipt-lines'
import {
  keepReceiptWidth,
  readReceiptWidth,
} from '@/shared/print/receipt/receipt-printer'
import { ReceiptSheet, receiptPaperSize } from '@/shared/print/receipt/receipt-sheet'
import { ReceiptWidthField } from '@/shared/print/receipt/receipt-width-field'
import { useReceiptPrinting } from '@/shared/print/receipt/use-receipt-printing'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { OpenedSale } from './opened-sale'
import { receiptBrandQuery } from './receipt-brand'
import { type ReceiptBrand, writeSaleReceipt } from './receipt-text'
import type { Sale } from './sale-requests'
import { saleReaders } from './sale-roles'

const texts = messages.receipt

export function ReceiptPage() {
  return (
    <RoleOnly title={texts.title} roles={saleReaders}>
      <OpenedSale>{(sale) => <OpenedReceipt sale={sale} />}</OpenedSale>
    </RoleOnly>
  )
}

function OpenedReceipt({ sale }: { sale: Sale }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const shop = useQuery(receiptBrandQuery(client, brand))
  if (shop.data) return <Receipt sale={sale} shop={shop.data} />
  return shop.isError ? (
    <RetryPage error={shop.error} onRetry={() => shop.refetch()} />
  ) : (
    <LoadingPage />
  )
}

function Receipt({ sale, shop }: { sale: Sale; shop: ReceiptBrand }) {
  const area = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(readReceiptWidth)
  const printing = useReceiptPrinting()
  const write = (columns: number) => writeSaleReceipt(sale, shop, columns)
  const lines = write(receiptColumns[width])
  const name = texts.of.replace('{number}', sale.document_number)
  return (
    <>
      <div className="print:hidden">
        <ScreenMessage
          title={texts.title}
          back={
            <BackLink to="/sales/$saleId" params={{ saleId: sale.id }}>
              {sale.document_number}
            </BackLink>
          }
        >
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
        <ReceiptSheet lines={lines} width={width} label={name} />
      </PrintArea>
    </>
  )
}
