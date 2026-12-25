import { Link, Outlet } from '@tanstack/react-router'
import {
  CircleUserRound,
  House,
  type LucideIcon,
  Menu,
  RotateCcwClock,
} from 'lucide-react'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { TaskList } from './task-list'
import { menuGroups } from './tasks'

type NavItem = {
  to: '/' | '/history' | '/menu' | '/account'
  label: string
  Icon: LucideIcon
}

const home: NavItem = { to: '/', label: messages.nav.home, Icon: House }
const history: NavItem = {
  to: '/history',
  label: messages.nav.history,
  Icon: RotateCcwClock,
}
const menu: NavItem = { to: '/menu', label: messages.nav.menu, Icon: Menu }
const account: NavItem = {
  to: '/account',
  label: messages.nav.account,
  Icon: CircleUserRound,
}

export function AppShell() {
  const { brand } = useCurrentStaff()
  const barItems = [home, history, ...(managesBrand(brand) ? [menu] : []), account]

  return (
    <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8">
      <nav
        aria-label={messages.nav.side}
        className="hidden flex-col gap-4 border-r py-6 pr-4 lg:flex"
      >
        <ul>
          {[home, history, account].map(({ to, label, Icon }) => (
            <li key={to}>
              <Link
                to={to}
                className="flex min-h-12 items-center gap-3 rounded-control px-3 font-semibold outline-none hover:bg-field focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-[current=page]:bg-field aria-[current=page]:text-primary"
              >
                <Icon aria-hidden className="size-5 shrink-0" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <TaskList groups={menuGroups(brand)} />
      </nav>
      <div className="pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <Outlet />
      </div>
      <nav
        aria-label={messages.nav.bar}
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg">
          {barItems.map(({ to, label, Icon }) => (
            <li key={to} className="min-w-0 flex-1">
              <Link
                to={to}
                className="flex h-16 flex-col items-center justify-center gap-1 text-muted-foreground text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 focus-visible:ring-inset aria-[current=page]:font-bold aria-[current=page]:text-primary"
              >
                <Icon aria-hidden className="size-6" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
