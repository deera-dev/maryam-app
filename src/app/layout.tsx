import { Link, Outlet } from '@tanstack/react-router'
import { SignOutButton } from '@/features/accounts/sign-out-button'
import { messages } from '@/shared/messages'

export function Layout() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4">
      <header className="flex h-16 items-center justify-between gap-4 border-b">
        <Link to="/" className="flex h-11 items-center font-extrabold text-xl">
          {messages.app.name}
        </Link>
        <SignOutButton />
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
