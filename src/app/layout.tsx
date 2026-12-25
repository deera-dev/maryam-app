import { Link, Outlet } from '@tanstack/react-router'
import { useSession } from '@/features/accounts/session'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { RouteProgress } from '@/shared/ui/route-progress'

export function Layout() {
  const { session } = useSession()
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5">
      <RouteProgress />
      <header className="flex h-16 items-center justify-between gap-4 border-b">
        <Link to="/" className="flex h-11 items-center font-extrabold text-xl">
          {messages.app.name}
        </Link>
        {session ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/account">{messages.account.title}</Link>
          </Button>
        ) : null}
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
