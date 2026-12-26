import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { type DeliveryPaper, DeliverySheet } from './delivery-sheet'

const texts = messages.delivery

type PrintDeliveryProps = { paper: DeliveryPaper; back: ReactNode }

export function PrintDelivery({ paper, back }: PrintDeliveryProps) {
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
        <ScreenMessage title={texts.print} body={texts.printHint} back={back}>
          <Button onClick={() => window.print()}>{texts.printNow}</Button>
        </ScreenMessage>
      </div>
      <DeliverySheet paper={paper} brandName={brand.name} sender={sender.data} />
    </>
  )
}
