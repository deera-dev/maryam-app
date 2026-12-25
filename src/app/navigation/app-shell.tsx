import { Link, Outlet } from '@tanstack/react-router'
import { cn } from '@/shared/cn'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { Icon } from '@/shared/icons/icon'
import type { IconName } from '@/shared/icons/shapes'
import { messages } from '@/shared/messages'
import { navRowClasses } from './nav-row'
import { TaskList } from './task-list'
import { menuGroups } from './tasks'

type NavItem = {
  to: '/' | '/history' | '/menu' | '/account'
  label: string
  icon: IconName
}

const home: NavItem = { to: '/', label: messages.nav.home, icon: 'home' }
const history: NavItem = {
  to: '/history',
  label: messages.nav.history,
  icon: 'history',
}
const menu: NavItem = { to: '/menu', label: messages.nav.menu, icon: 'menu' }
const account: NavItem = {
  to: '/account',
  label: messages.nav.account,
  icon: 'account',
}

function NavIcon({ name, className }: { name: IconName; className: string }) {
  return (
    <>
      <Icon name={name} className={cn(className, 'group-aria-[current=page]:hidden')} />
      <Icon
        name={name}
        filled
        className={cn(className, 'hidden group-aria-[current=page]:block')}
      />
    </>
  )
}

export function AppShell() {
  const { brand } = useCurrentStaff()
  const barItems = [home, history, ...(managesBrand(brand) ? [menu] : []), account]

  return (
    <div className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10 lg:[--satin-start:calc(-19.5rem-var(--gutter))]">
      <nav
        aria-label={messages.nav.side}
        className="panel hidden flex-col gap-1 self-start p-3 lg:mt-1 lg:mb-10 lg:flex"
      >
        <ul>
          {[home, history, account].map(({ to, label, icon }) => (
            <li key={to}>
              <Link to={to} className={cn(navRowClasses, 'group')}>
                <NavIcon name={icon} className="mx-1.5 size-6" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <TaskList groups={menuGroups(brand)} />
      </nav>
      <div className="pb-[calc(7rem+env(safe-area-inset-bottom))] lg:max-w-5xl lg:pb-0">
        <Outlet />
      </div>
      <nav
        aria-label={messages.nav.bar}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-[calc(var(--gutter)-0.25rem)] pb-[calc(1rem+env(safe-area-inset-bottom))] lg:hidden"
      >
        <ul className="pointer-events-auto mx-auto flex max-w-lg rounded-[2.25rem] bg-card p-1.5 shadow-raised">
          {barItems.map(({ to, label, icon }) => (
            <li key={to} className="min-w-0 flex-1">
              <Link
                to={to}
                className="group press flex h-15 flex-col items-center justify-center gap-0.5 rounded-full font-semibold text-muted-foreground text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-[current=page]:bg-current-page aria-[current=page]:font-bold aria-[current=page]:text-on-chosen aria-[current=page]:[--icon-mark:var(--current-page)]"
              >
                <NavIcon name={icon} className="size-6.5" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
