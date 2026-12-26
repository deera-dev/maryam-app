import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import type { WorkOrderFields } from './work-order-form'
import { previewCode } from './work-order-requests'

const texts = messages.workOrder

type WorkOrderCodeProps = { form: WorkOrderFields; orderId: string }

export function WorkOrderCode({ form, orderId }: WorkOrderCodeProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { register, watch, formState } = form
  const typed = watch('short_code').trim()
  const order = {
    brand_id: brand.id,
    work_order_id: orderId,
    cutter_id: watch('cutter_id'),
    main_fabric_id: watch('main_fabric_id'),
    ...(typed.length === 3 ? { short_code: typed } : {}),
  }
  const isKnown = order.cutter_id !== '' && order.main_fabric_id !== ''
  const code = useQuery({
    queryKey: ['work_orders', 'code', order],
    queryFn: () => previewCode(client, order),
    enabled: isKnown,
    placeholderData: keepPreviousData,
  })

  return (
    <section aria-labelledby="order-code" className="flex min-w-0 flex-col gap-3">
      <h2 id="order-code" className="title text-2xl">
        {messages.cutting.code}
      </h2>
      <div
        role="status"
        className="panel flex min-h-24 flex-col justify-center gap-1 p-5"
      >
        {isKnown ? (
          <>
            <p className="title min-h-9 break-words text-3xl">{code.data}</p>
            <p className="text-muted-foreground">{texts.codeHint}</p>
          </>
        ) : (
          <p className="text-muted-foreground">{texts.codeWaits}</p>
        )}
      </div>
      {isKnown ? (
        <FormField
          label={messages.cutting.shortCode}
          hint={messages.cutting.shortCodeHint}
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={3}
          className="uppercase"
          error={formState.errors.short_code?.message}
          {...register('short_code')}
        />
      ) : null}
    </section>
  )
}
