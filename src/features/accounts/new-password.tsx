import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { readErrorCode } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { useRulesForm } from '@/shared/use-rules-form'
import { AccountForm } from './account-form'
import { signIn } from './account-requests'
import { BackToSignIn } from './back-to-sign-in'
import { newPasswordRules } from './form-rules'
import { finishPasswordRequest, type Ticket } from './password-request'

const text = messages.forgotPassword

type NewPasswordProps = { ticket: Ticket; onForget: () => void }

export function NewPassword({ ticket, onForget }: NewPasswordProps) {
  const client = useClient()
  const navigate = useNavigate()
  const form = useRulesForm(newPasswordRules(ticket.username), { next: '' })
  const save = useMutation({
    gcTime: 0,
    mutationFn: async (password: string) => {
      await finishPasswordRequest(client, ticket.token, password)
      toast(text.saved, { id: 'password-saved' })
      await signIn(client, { username: ticket.username, password }).catch(() =>
        navigate({ to: '/sign-in' }),
      )
    },
    onSuccess: onForget,
  })

  return (
    <ScreenMessage
      withMark
      back={<BackToSignIn />}
      title={text.approvedTitle}
      body={text.approvedBody}
    >
      <AccountForm onSubmit={form.handleSubmit(({ next }) => save.mutate(next))}>
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={ticket.username}
          readOnly
          hidden
        />
        <FormField
          label={text.next}
          hint={messages.field.passwordHint}
          type="password"
          autoComplete="new-password"
          error={form.formState.errors.next?.message}
          {...form.register('next')}
        />
        <FormError error={save.error} />
        <Button type="submit" pending={save.isPending}>
          {text.save}
        </Button>
      </AccountForm>
      {readErrorCode(save.error) === 'password_request_ended' ? (
        <Button variant="outline" onClick={onForget}>
          {text.again}
        </Button>
      ) : null}
    </ScreenMessage>
  )
}
