import { useMutation } from '@tanstack/react-query'
import { ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import type { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { readErrorCode } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { useRulesForm } from '@/shared/use-rules-form'
import { changeOwnPassword, signIn } from './account-requests'
import { rowClasses } from './choice-row'
import { ownPasswordRules } from './form-rules'

const fieldRefusals = {
  invalid_credentials: ['current', messages.ownPassword.wrongCurrent],
  same_password: ['next', messages.ownPassword.sameAsCurrent],
} as const

export function ChangePassword() {
  return (
    <Sheet
      name="own-password"
      title={messages.ownPassword.title}
      trigger={
        <button type="button" className={rowClasses}>
          <span className="font-semibold">{messages.ownPassword.title}</span>
          <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        </button>
      }
    >
      {(close) => <PasswordForm onSaved={close} />}
    </Sheet>
  )
}

function PasswordForm({ onSaved }: { onSaved: () => void }) {
  const client = useClient()
  const { username } = useCurrentStaff()
  const form = useRulesForm(ownPasswordRules, { current: '', next: '' })
  const { errors } = form.formState

  const save = useMutation({
    gcTime: 0,
    mutationFn: async (values: z.infer<typeof ownPasswordRules>) => {
      await signIn(client, { username, password: values.current })
      await changeOwnPassword(client, values)
    },
    onSuccess: () => {
      toast(messages.ownPassword.saved)
      onSaved()
    },
    onError: (error) => {
      const refusal = findFieldRefusal(error)
      if (!refusal) return
      const [field, message] = refusal
      form.setError(field, { message }, { shouldFocus: true })
    },
  })

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={form.handleSubmit((values) => save.mutate(values))}
    >
      <p>{messages.ownPassword.body}</p>
      <FormField
        label={messages.ownPassword.current}
        type="password"
        autoComplete="current-password"
        error={errors.current?.message}
        {...form.register('current')}
      />
      <FormField
        label={messages.ownPassword.next}
        hint={messages.field.passwordHint}
        type="password"
        autoComplete="new-password"
        error={errors.next?.message}
        {...form.register('next')}
      />
      <FormError error={findFieldRefusal(save.error) ? null : save.error} />
      <Button type="submit" pending={save.isPending}>
        {messages.ownPassword.save}
      </Button>
    </form>
  )
}

function findFieldRefusal(error: unknown) {
  return fieldRefusals[readErrorCode(error) as keyof typeof fieldRefusals]
}
