import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { hasBluetooth } from '@/shared/print/bluetooth'
import { useReceiptPrinting } from '@/shared/print/receipt/use-receipt-printing'
import type { PageLink } from '@/shared/records/role-only'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { receiptBrandQuery } from './receipt-brand'
import type { WriteReceipt } from './receipt-parts'

const texts = messages.receipt

type PrintReceiptProps = { write: WriteReceipt; page: PageLink }

export function PrintReceipt({ write, page }: PrintReceiptProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { data: shop } = useQuery(receiptBrandQuery(client, brand))
  const printing = useReceiptPrinting()
  return (
    <>
      {hasBluetooth() ? (
        <Button
          variant="outline"
          disabled={!shop}
          pending={printing.isPending}
          onClick={() => shop && printing.mutate((columns) => write(shop, columns))}
        >
          {texts.print}
        </Button>
      ) : null}
      <Button asChild variant="outline">
        <Link {...page}>{texts.see}</Link>
      </Button>
      <FormError error={printing.error} />
    </>
  )
}
