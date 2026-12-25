import { Link, Outlet } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { RouteProgress } from '@/shared/ui/route-progress'

export function Layout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5">
      <RouteProgress />
      <header className="flex h-16 items-center border-b">
        <Link to="/" className="flex h-11 items-center font-extrabold text-xl">
          {messages.app.name}
        </Link>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
