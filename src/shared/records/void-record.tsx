import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toast } from 'sonner'
import { useCurrentStaff, voidsAll } from '@/shared/current-staff'
import { formatTime } from '@/shared/format'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { refreshRecords } from './refresh-records'

const texts = messages.void

type VoidRecordProps = {
  name: string
  title: string
  body: string
  ownVoidUntil: string | null
  change: (reason: string) => Promise<unknown>
}

export function VoidRecord({ name, title, ownVoidUntil, ...form }: VoidRecordProps) {
  const { brand } = useCurrentStaff()
  return (
    <div className="flex flex-col items-start gap-2">
      <Sheet
        name={name}
        title={title}
        trigger={
          <Button variant="outline" className="text-destructive">
            {title}
          </Button>
        }
      >
        {(close) => <VoidForm title={title} onVoided={close} {...form} />}
      </Sheet>
      {ownVoidUntil && !voidsAll(brand) ? (
        <p className="text-muted-foreground">
          {texts.until.replace('{time}', formatTime(ownVoidUntil))}
        </p>
      ) : null}
    </div>
  )
}

type VoidFormProps = Pick<VoidRecordProps, 'title' | 'body' | 'change'> & {
  onVoided: () => void
}

function VoidForm({ title, body, change, onVoided }: VoidFormProps) {
  const queryClient = useQueryClient()
  const [reason, setReason] = useState('')
  const [isChecked, setChecked] = useState(false)
  const missing = isChecked && !reason.trim()
  const voiding = useMutation({
    mutationFn: () => change(reason),
    onSuccess: () => {
      onVoided()
      toast(texts.done)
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
        if (reason.trim()) voiding.mutate()
      }}
    >
      <p>{body}</p>
      <FormField
        label={texts.reason}
        autoComplete="off"
        maxLength={500}
        error={missing ? texts.checkReason : undefined}
        value={reason}
        onChange={({ target }) => setReason(target.value)}
      />
      <FormError error={voiding.error} />
      <Button type="submit" variant="destructive" pending={voiding.isPending}>
        {title}
      </Button>
    </form>
  )
}
