import { useMutation, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { BackToSignIn } from './back-to-sign-in'
import { NewPassword } from './new-password'
import { checkPasswordRequest, type Ticket } from './password-request'

const checkEvery = 15_000
const text = messages.forgotPassword

type PasswordRequestProgressProps = { ticket: Ticket; onForget: () => void }

export function PasswordRequestProgress({
  ticket,
  onForget,
}: PasswordRequestProgressProps) {
  const client = useClient()
  const request = useQuery({
    queryKey: ['password-request', ticket.token],
    queryFn: () => checkPasswordRequest(client, ticket.token),
    refetchInterval: ({ state }) =>
      state.data === undefined || state.data === 'waiting' ? checkEvery : false,
  })

  const again = useMutation({ mutationFn: () => request.refetch() })

  if (request.data === 'approved') {
    return <NewPassword ticket={ticket} onForget={onForget} />
  }
  if (request.data === 'rejected') {
    return (
      <EndedRequest
        title={text.rejectedTitle}
        body={text.rejectedBody}
        onForget={onForget}
      />
    )
  }
  if (request.data === 'expired' || request.data === 'used') {
    return (
      <EndedRequest
        title={text.expiredTitle}
        body={text.expiredBody}
        onForget={onForget}
      />
    )
  }
  return (
    <ScreenMessage
      withMark
      back={<BackToSignIn />}
      title={text.waitingTitle}
      body={text.waitingBody}
    >
      <dl className="panel flex w-full max-w-sm flex-col gap-1 p-5">
        <dt className="font-semibold">{text.code}</dt>
        <dd className="title text-6xl tracking-[0.2em]">{ticket.code}</dd>
        <dd className="break-words pt-2 text-muted-foreground">
          {text.username.replace('{name}', ticket.username)}
        </dd>
      </dl>
      <p className="max-w-sm">{text.codeHint}</p>
      <FormError error={request.error} />
      <Button pending={again.isPending} onClick={() => again.mutate()}>
        {text.checkAgain}
      </Button>
      <Button variant="link" size="inline" onClick={onForget}>
        {text.otherName}
      </Button>
    </ScreenMessage>
  )
}

type EndedRequestProps = { title: string; body: string; onForget: () => void }

function EndedRequest({ title, body, onForget }: EndedRequestProps) {
  return (
    <ScreenMessage withMark back={<BackToSignIn />} title={title} body={body}>
      <Button onClick={onForget}>{text.again}</Button>
    </ScreenMessage>
  )
}
