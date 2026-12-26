import { Link } from '@tanstack/react-router'
import { MaryamMark } from '@/shared/brand/maryam-mark'
import { messages } from '@/shared/messages'
import { RouteProgress } from '@/shared/ui/route-progress'
import { SteadyPage } from './navigation/steady-page'

export function Layout() {
  return (
    <div className="before:satin relative isolate flex min-h-dvh flex-col overflow-x-clip px-(--gutter) before:absolute before:top-0 before:left-0 before:-z-20 before:h-16 before:w-screen before:bg-satin print:min-h-0 print:px-0 print:before:hidden">
      <RouteProgress />
      <header className="flex h-16 items-center text-on-satin print:hidden">
        <Link
          to="/"
          className="flex h-11 items-center gap-2.5 rounded-full font-bold text-lg outline-none focus-visible:ring-[3px] focus-visible:ring-on-satin/70 lg:text-xl"
        >
          <MaryamMark className="h-7 text-satin-icon" />
          {messages.app.name}
        </Link>
      </header>
      <main className="flex-1">
        <SteadyPage />
      </main>
    </div>
  )
}
