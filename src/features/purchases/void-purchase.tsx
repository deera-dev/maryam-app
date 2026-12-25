import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { formatTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { type Purchase, voidPurchase } from './purchase-requests'

const texts = messages.purchase

export function VoidPurchase({ purchase }: { purchase: Purchase }) {
  if (!purchase.can_void) return null
  return (
    <div className="flex flex-col items-start gap-2">
      <Sheet
        name="void-purchase"
        title={texts.void}
        trigger={
          <Button variant="outline" className="text-destructive">
            {texts.void}
          </Button>
        }
      >
        {(close) => <VoidForm purchaseId={purchase.id} onVoided={close} />}
      </Sheet>
      {purchase.own_void_until ? (
        <p className="text-muted-foreground">
          {texts.voidUntil.replace('{time}', formatTime(purchase.own_void_until))}
        </p>
      ) : null}
    </div>
  )
}

function VoidForm(props: { purchaseId: string; onVoided: () => void }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const [reason, setReason] = useState('')
  const [isChecked, setChecked] = useState(false)
  const missing = isChecked && !reason.trim()
  const change = useMutation({
    mutationFn: () => voidPurchase(client, props.purchaseId, reason),
    onSuccess: () => {
      props.onVoided()
      toast(texts.voided)
    },
    onSettled: () => refreshRecords(queryClient),
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault()
        setChecked(true)
        if (reason.trim()) change.mutate()
      }}
    >
      <p>{texts.voidBody}</p>
      <FormField
        label={texts.voidReason}
        autoComplete="off"
        maxLength={500}
        error={missing ? texts.checkReason : undefined}
        value={reason}
        onChange={({ target }) => setReason(target.value)}
      />
      <FormError error={change.error} />
      <Button type="submit" variant="destructive" pending={change.isPending}>
        {texts.void}
      </Button>
    </form>
  )
}
