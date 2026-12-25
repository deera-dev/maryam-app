import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { stockReaders } from '@/shared/stock/stock-roles'
import { Button } from '@/shared/ui/button'
import type { Delivery } from './delivery-requests'
import { DeliverySheet } from './delivery-sheet'
import { DeliveryLink, OpenedDelivery } from './opened-delivery'

const texts = messages.delivery

export function PrintDeliveryPage() {
  return (
    <RoleOnly title={texts.print} roles={stockReaders}>
      <OpenedDelivery>
        {(delivery) => <PrintDelivery delivery={delivery} />}
      </OpenedDelivery>
    </RoleOnly>
  )
}

function PrintDelivery({ delivery }: { delivery: Delivery }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const sender = useQuery({
    queryKey: ['brand_settings', 'document', brand.id],
    queryFn: async () => {
      const { data, error } = await client
        .from('brand_settings')
        .select('address, whatsapp_number, document_footer')
        .eq('brand_id', brand.id)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })

  if (sender.data === undefined) {
    return sender.isError ? (
      <RetryPage error={sender.error} onRetry={() => sender.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  return (
    <>
      <style>{'@page { size: A4; margin: 12mm; }'}</style>
      <div className="print:hidden">
        <ScreenMessage
          title={texts.print}
          body={texts.printHint}
          back={<DeliveryLink delivery={delivery} />}
        >
          <Button onClick={() => window.print()}>{texts.printNow}</Button>
        </ScreenMessage>
      </div>
      <DeliverySheet delivery={delivery} brandName={brand.name} sender={sender.data} />
    </>
  )
}
