import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { appPages, type PageId } from './app-pages'
import type { bothSides } from './pay-sides'

type PaySideSwitchProps = { sides: ReturnType<typeof bothSides>; here: PageId }

export function PaySideSwitch({ sides, here }: PaySideSwitchProps) {
  if (sides.length === 0) return null
  return (
    <nav aria-label={messages.menu.paySide} className="w-full pb-2 sm:w-auto">
      <ul className="flex gap-1 rounded-full bg-card p-1 shadow-card">
        {sides.map(({ side, page }) => (
          <li key={side} className="min-w-0 flex-1">
            <Link
              to={appPages[page].to}
              activeOptions={{ exact: true, includeSearch: false }}
              className="press flex min-h-11 items-center justify-center rounded-full px-6 font-semibold text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-[current=page]:bg-main aria-[current=page]:font-bold aria-[current=page]:text-on-main"
              {...(page === here ? { 'aria-current': 'page' } : {})}
            >
              {messages.menu.paySides[side]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
