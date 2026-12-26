import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { hasBluetooth } from '@/shared/print/bluetooth'
import { useReceiptPrinting } from '@/shared/print/receipt/use-receipt-printing'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { receiptBrandQuery } from './receipt-brand'
import { writeSaleReceipt } from './receipt-text'
import type { Sale } from './sale-requests'

const texts = messages.receipt

export function PrintReceipt({ sale }: { sale: Sale }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const shop = useQuery(receiptBrandQuery(client, brand))
  const printing = useReceiptPrinting()
  const { data } = shop
  return (
    <>
      {hasBluetooth() ? (
        <Button
          variant="outline"
          disabled={!data}
          pending={printing.isPending}
          onClick={() =>
            data && printing.mutate((columns) => writeSaleReceipt(sale, data, columns))
          }
        >
          {texts.print}
        </Button>
      ) : null}
      <Button asChild variant="outline">
        <Link to="/print/sales/$saleId" params={{ saleId: sale.id }}>
          {texts.see}
        </Link>
      </Button>
      <FormError error={printing.error} />
    </>
  )
}
