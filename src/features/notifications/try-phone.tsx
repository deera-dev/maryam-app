import { useMutation } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { tryPhone } from '@/shared/push/push-phone'
import { readPushPlace } from '@/shared/push/push-place'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { Sheet } from '@/shared/ui/sheet'
import { StepList } from '@/shared/ui/step-list'

const texts = messages.notification.phone

export function TryPhone({ children }: { children: ReactNode }) {
  const client = useClient()
  const trying = useMutation({ mutationFn: () => tryPhone(client) })

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-6">
        <Button
          variant="link"
          size="inline"
          pending={trying.isPending}
          onClick={() => trying.mutate()}
        >
          {texts.try}
        </Button>
        {children}
      </div>
      <div role="status" className="flex flex-col gap-3 empty:hidden">
        {trying.isPending ? (
          <p className="text-muted-foreground">{texts.waiting}</p>
        ) : null}
        {trying.isSuccess ? <TryResult hasArrived={trying.data} /> : null}
      </div>
      <FormError error={trying.error} />
    </>
  )
}

function TryResult({ hasArrived }: { hasArrived: boolean }) {
  const place = readPushPlace()
  const text = hasArrived ? texts.arrived : texts.missing
  const steps = texts.steps[place]
  return (
    <>
      <p className="font-bold">{text.replace('{place}', texts.places[place])}</p>
      {hasArrived ? (
        <Sheet
          name="push-steps"
          title={texts.notSeen}
          trigger={
            <Button variant="link" size="inline" className="self-start">
              {texts.notSeen}
            </Button>
          }
        >
          {() => <StepList steps={steps} />}
        </Sheet>
      ) : (
        <StepList steps={[texts.reconnect, ...steps]} />
      )}
    </>
  )
}
