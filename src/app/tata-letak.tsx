import { Link, Outlet } from '@tanstack/react-router'
import { teks } from '@/shared/teks'

export function TataLetak() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4">
      <header className="flex h-16 items-center border-b">
        <Link to="/" className="flex h-11 items-center font-semibold text-lg">
          {teks.aplikasi.nama}
        </Link>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}
