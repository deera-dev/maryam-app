import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ComponentProps, ReactNode } from 'react'
import { toast } from 'sonner'
import { z } from 'zod'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'

const texts = messages.correction

export const reasonRule = z.string().trim().min(1, messages.void.checkReason).max(500)

type CorrectRecordProps = {
  name: string
  title: string
  children: (close: () => void) => ReactNode
}

export function CorrectRecord({ name, title, children }: CorrectRecordProps) {
  return (
    <Sheet
      name={name}
      title={title}
      trigger={
        <Button variant="outline" size="sm" className="shrink-0 self-start">
          {texts.open}
        </Button>
      }
    >
      {children}
    </Sheet>
  )
}

export function useCorrection<Values>(
  change: (values: Values) => Promise<unknown>,
  onDone: () => void,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: change,
    onSuccess: () => {
      onDone()
      toast(texts.done)
    },
    onSettled: () => refreshRecords(queryClient),
  })
}

type CorrectionFormProps = {
  body: string
  reason: ComponentProps<typeof FormField>
  saving: { error: Error | null; isPending: boolean }
  onSubmit: ComponentProps<'form'>['onSubmit']
  children: ReactNode
}

export function CorrectionForm({
  body,
  reason,
  saving,
  onSubmit,
  children,
}: CorrectionFormProps) {
  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={onSubmit}>
      <p>{body}</p>
      {children}
      <FormField autoComplete="off" maxLength={500} {...reason} />
      <FormError error={saving.error} />
      <Button type="submit" pending={saving.isPending}>
        {texts.save}
      </Button>
    </form>
  )
}
