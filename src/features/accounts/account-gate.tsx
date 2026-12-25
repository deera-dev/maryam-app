import { useQuery } from '@tanstack/react-query'
import { Navigate, Outlet } from '@tanstack/react-router'
import { useEffect } from 'react'
import { useClient } from '@/lib/supabase'
import { CurrentStaffProvider, type StaffBrand } from '@/shared/current-staff'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { useBrandColor } from '@/shared/theme/use-brand-color'
import { Button } from '@/shared/ui/button'
import { idleMinutes, loadAccount } from './account-requests'
import { useCurrentBrand } from './current-brand'
import { useIdle } from './idle'
import { PasswordForm } from './password-form'
import { useSession } from './session'
import { SignOutButton } from './sign-out-button'

export function AccountGate() {
  const { session } = useSession()
  if (session === undefined) return <LoadingPage />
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
      <RetryPage error={account.error} onRetry={() => account.refetch()}>
        <SignOutButton />
      </RetryPage>
    ) : (
      <LoadingPage />
    )
  }
  if (account.data === null || account.data.status === 'closed') {
    return (
      <ScreenMessage
        title={messages.account.closedTitle}
        body={messages.account.closedBody}
      >
        <SignOutButton />
      </ScreenMessage>
    )
  }
  if (account.data.status === 'active' && account.data.must_change_password) {
    return (
      <ScreenMessage
        title={messages.ownPassword.firstTitle}
        body={messages.ownPassword.firstBody}
      >
        <PasswordForm onSaved={() => account.refetch()} />
        <SignOutButton />
      </ScreenMessage>
    )
  }
  if (account.data.brands === null) {
    return (
      <ScreenMessage
        title={messages.account.waitingTitle}
        body={messages.account.waitingBody}
      >
        <p className="font-medium">{account.data.username}</p>
        <Button pending={account.isFetching} onClick={() => account.refetch()}>
          {messages.account.checkAgain}
        </Button>
        <SignOutButton />
      </ScreenMessage>
    )
  }
  return <ActiveAccount username={account.data.username} brands={account.data.brands} />
}

type ActiveAccountProps = { username: string; brands: StaffBrand[] }

function ActiveAccount({ username, brands }: ActiveAccountProps) {
  const { brand, chooseBrand } = useCurrentBrand(brands)
  useBrandColor(brand?.primary_color ?? null)

  if (useIdle(idleMinutes(brands))) return <IdleAccount />
  if (!brand) {
    return (
      <ScreenMessage
        title={messages.account.noRoleTitle}
        body={messages.account.noRoleBody}
      >
        <p className="font-bold">{username}</p>
        <SignOutButton />
      </ScreenMessage>
    )
  }
  return (
    <CurrentStaffProvider value={{ username, brand, brands, chooseBrand }}>
      <Outlet />
    </CurrentStaffProvider>
  )
}

function IdleAccount() {
  const { signOut } = useSession()

  useEffect(() => {
    signOut('idle')
  }, [signOut])

  return <LoadingPage />
}
