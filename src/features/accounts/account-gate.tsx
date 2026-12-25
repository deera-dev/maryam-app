import { useQuery } from '@tanstack/react-query'
import { Navigate, Outlet } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useClient } from '@/lib/supabase'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { useBrandColor } from '@/shared/theme/use-brand-color'
import { Button } from '@/shared/ui/button'
import { loadAccount } from './account-requests'
import { useIdle } from './idle'
import { useSession } from './session'

export function AccountGate() {
  const { session } = useSession()
  if (session === undefined) return <Loading />
  if (session === null) return <Navigate to="/sign-in" replace />
  return <AccountStatus userId={session.user.id} />
}

function AccountStatus({ userId }: { userId: string }) {
  const client = useClient()
  const account = useQuery({
    queryKey: ['account', userId],
    queryFn: () => loadAccount(client),
  })

  if (account.data === undefined) {
    return account.isError ? (
      <RetryMessage error={account.error} onRetry={() => account.refetch()} />
    ) : (
      <Loading />
    )
  }
  if (account.data === null || account.data.status === 'closed') {
    return (
      <ScreenMessage
        title={messages.account.closedTitle}
        body={messages.account.closedBody}
      />
    )
  }
  if (account.data.choices === null) {
    return (
      <ScreenMessage
        title={messages.account.waitingTitle}
        body={messages.account.waitingBody}
      >
        <p className="font-medium">{account.data.username}</p>
        <Button pending={account.isFetching} onClick={() => account.refetch()}>
          {messages.account.checkAgain}
        </Button>
      </ScreenMessage>
    )
  }
  return <ActiveAccount {...account.data.choices} />
}

type ActiveAccountProps = { idleMinutes: number; brandColor: string | null }

function ActiveAccount({ idleMinutes, brandColor }: ActiveAccountProps) {
  useBrandColor(brandColor)
  return useIdle(idleMinutes) ? <IdleAccount /> : <Outlet />
}

function IdleAccount() {
  const { signOut } = useSession()

  useEffect(() => {
    signOut('idle')
  }, [signOut])

  return <Loading />
}
