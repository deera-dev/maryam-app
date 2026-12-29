import { useMutation } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { readErrorCode } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { useRulesForm } from '@/shared/use-rules-form'
import { AccountForm } from './account-form'
import { changeOwnPassword } from './account-requests'
import { type OwnPassword, ownPasswordRules } from './form-rules'

const fieldRefusals = {
  invalid_credentials: ['current', messages.ownPassword.wrongCurrent],
  same_password: ['next', messages.ownPassword.sameAsCurrent],
} as const

function findFieldRefusal(error: unknown) {
  return fieldRefusals[readErrorCode(error) as keyof typeof fieldRefusals]
}

type PasswordFormProps = { username: string; onSaved: () => unknown }

export function PasswordForm({ username, onSaved }: PasswordFormProps) {
  const client = useClient()
  const form = useRulesForm(ownPasswordRules(username), { current: '', next: '' })
  const { errors } = form.formState

  const save = useMutation({
    gcTime: 0,
    mutationFn: (values: OwnPassword) => changeOwnPassword(client, values),
    onSuccess: onSaved,
    onError: (error) => {
      const refusal = findFieldRefusal(error)
      if (!refusal) return
      const [field, message] = refusal
      form.setError(field, { message }, { shouldFocus: true })
    },
  })

  return (
    <AccountForm onSubmit={form.handleSubmit((values) => save.mutate(values))}>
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
    </AccountForm>
  )
}
