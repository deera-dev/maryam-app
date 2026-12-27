import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ComponentProps, ReactNode } from 'react'
import { toast } from 'sonner'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { Sheet } from '@/shared/ui/sheet'

type PeriodChangeProps = {
  name: string
  title: string
  done: string
  variant?: ComponentProps<typeof Button>['variant']
  change: () => Promise<unknown>
  children: ReactNode
}

export function PeriodChange({
  name,
  title,
  variant,
  children,
  ...form
}: PeriodChangeProps) {
  return (
    <Sheet
      name={name}
      title={title}
      trigger={
        <Button variant={variant} className="self-start">
          {title}
        </Button>
      }
    >
      {(close) => (
        <ConfirmChange title={title} onDone={close} {...form}>
          {children}
        </ConfirmChange>
      )}
    </Sheet>
  )
}

type ConfirmChangeProps = Omit<PeriodChangeProps, 'name' | 'variant'> & {
  onDone: () => void
}

function ConfirmChange({ title, done, change, onDone, children }: ConfirmChangeProps) {
  const queryClient = useQueryClient()
  const changing = useMutation({
    mutationFn: change,
    onSuccess: () => {
      onDone()
      toast(done)
    },
    onSettled: () => queryClient.invalidateQueries(),
  })

  return (
    <div className="flex flex-col gap-5">
      {children}
      <FormError error={changing.error} />
      <Button pending={changing.isPending} onClick={() => changing.mutate()}>
        {title}
      </Button>
    </div>
  )
}
