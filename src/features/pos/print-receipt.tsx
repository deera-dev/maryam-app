import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { hasBluetooth } from '@/shared/print/bluetooth'
import { receiptBrandQuery } from '@/shared/print/receipt/receipt-brand'
import type { WriteReceipt } from '@/shared/print/receipt/receipt-parts'
import { useReceiptPrinting } from '@/shared/print/receipt/use-receipt-printing'
import type { PageLink } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

const texts = messages.receipt

type PrintReceiptProps = { write: WriteReceipt; page: PageLink }

export function PrintReceipt({ write, page }: PrintReceiptProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { data: shop } = useQuery(receiptBrandQuery(client, brand))
  const printing = useReceiptPrinting()
  if (!hasBluetooth()) return <ReceiptLink page={page}>{texts.print}</ReceiptLink>
  return (
    <>
      <Button
        variant="outline"
        disabled={!shop}
        pending={printing.isPending}
        onClick={() => shop && printing.mutate((columns) => write(shop, columns))}
      >
        {texts.print}
      </Button>
      <FormError error={printing.error} />
    </>
  )
}

export function OtherWayToPrint({ page }: { page: PageLink }) {
  return hasBluetooth() ? <ReceiptLink page={page}>{texts.otherWay}</ReceiptLink> : null
}

function ReceiptLink({ page, children }: { page: PageLink; children: string }) {
  return (
    <Button asChild variant="outline">
      <Link {...page}>{children}</Link>
    </Button>
  )
}
