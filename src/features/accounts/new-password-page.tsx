import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Navigate, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { AccountForm } from './account-form'
import { changePassword, loadPasswordStep } from './account-requests'
import { newPasswordRules } from './form-rules'
import { SecondFactor } from './second-factor'
import { useSession } from './session'
import { useRulesForm } from './use-rules-form'

export function NewPasswordPage() {
  const client = useClient()
  const { session } = useSession()
  const queryClient = useQueryClient()
  const step = useQuery({
    queryKey: ['password-step'],
    queryFn: () => loadPasswordStep(client),
    enabled: !!session,
    gcTime: 0,
  })

  if (session === null) return <Navigate to="/sign-in" replace />
  if (step.isError) {
    return <RetryMessage error={step.error} onRetry={() => step.refetch()} />
  }
  if (step.data === undefined) return <Loading />
  if (step.data === 'refused') return <Navigate to="/" replace />
  if (step.data === 'code') {
    return <SecondFactor onDone={() => queryClient.invalidateQueries()} />
  }
  return <NewPasswordForm />
}

function NewPasswordForm() {
  const client = useClient()
  const navigate = useNavigate()
  const form = useRulesForm(newPasswordRules, { password: '' })
  const change = useMutation({
    mutationFn: ({ password }: { password: string }) => changePassword(client, password),
    onSuccess: () => {
      toast(messages.newPassword.saved)
      return navigate({ to: '/', replace: true })
    },
  })

  return (
    <ScreenMessage title={messages.newPassword.title}>
      <AccountForm onSubmit={form.handleSubmit((values) => change.mutate(values))}>
        <FormField
          label={messages.field.newPassword}
          hint={messages.field.passwordHint}
          type="password"
          autoComplete="new-password"
          error={form.formState.errors.password?.message}
          {...form.register('password')}
        />
        <FormError error={change.error} />
        <Button type="submit" pending={change.isPending}>
          {messages.newPassword.submit}
        </Button>
      </AccountForm>
    </ScreenMessage>
  )
}
