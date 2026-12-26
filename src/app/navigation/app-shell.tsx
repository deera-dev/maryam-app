import { Link, useLocation } from '@tanstack/react-router'
import { BellLink } from '@/features/notifications/bell-link'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { Icon } from '@/shared/icons/icon'
import type { IconName } from '@/shared/icons/shapes'
import { messages } from '@/shared/messages'
import { HeaderNoteProvider } from '@/shared/screen-header'
import { useSearchShortcut } from '../search/use-search-keys'
import { useLoadAhead } from './load-ahead'
import { NavRow, navRowClasses } from './nav-row'
import { SectionBar } from './section-bar'
import { SectionLinks } from './section-links'
import { menuSections, placeAt } from './sections'
import { SteadyPage } from './steady-page'

type NavItem = {
  to: '/' | '/search' | '/menu' | '/account'
  label: string
  icon: IconName
}

const home: NavItem = { to: '/', label: messages.nav.home, icon: 'home' }
const search: NavItem = { to: '/search', label: messages.nav.search, icon: 'search' }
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
  const { pathname } = useLocation()
  const place = placeAt(brand, pathname)
  useSearchShortcut()
  useLoadAhead()

  return (
    <div className="lg:grid lg:grid-cols-[19rem_minmax(0,1fr)] lg:gap-10 lg:[--satin-start:calc(-21.5rem-var(--gutter))]">
      <nav
        aria-label={messages.nav.side}
        className="panel hidden flex-col gap-1 self-start p-3 lg:mt-1 lg:mb-10 lg:flex"
      >
        <Link
          to={search.to}
          aria-keyshortcuts="Control+K"
          className="press mb-2 flex min-h-13 items-center gap-3 rounded-full border border-field-border bg-card px-4 font-semibold text-muted-foreground outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-[current=page]:text-primary"
        >
          <Icon name="search" className="size-6 text-primary" />
          <span className="flex-1">{messages.search.label}</span>
          <kbd aria-hidden className="font-sans">
            {messages.search.keys}
          </kbd>
        </Link>
        <ul>
          {[home, account].map(({ to, label, icon }) => (
            <li key={to}>
              <Link to={to} className={cn(navRowClasses, 'group')}>
                <NavIcon name={icon} className="mx-1.5 size-6" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <ul aria-label={messages.menu.list}>
          {menuSections(brand).map((section) => (
            <li key={section.id}>
              <NavRow
                to={section.to}
                icon={section.icon}
                name={section.name}
                about={section.about}
                isCurrent={section.id === place?.section.id}
                isCompact
              />
              <SectionLinks section={section} here={place?.page} isCompact />
            </li>
          ))}
        </ul>
      </nav>
      <div className="absolute top-0 right-(--gutter) flex h-16 items-center print:hidden">
        <BellLink />
      </div>
      <div className="pb-[calc(7rem+env(safe-area-inset-bottom))] lg:max-w-5xl lg:pb-0">
        <HeaderNoteProvider value={<SectionBar />}>
          <SteadyPage />
        </HeaderNoteProvider>
      </div>
      <nav
        aria-label={messages.nav.bar}
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-[calc(var(--gutter)-0.25rem)] pb-[calc(1rem+env(safe-area-inset-bottom))] lg:hidden"
      >
        <ul className="pointer-events-auto mx-auto flex max-w-lg rounded-[2.25rem] bg-card p-1.5 shadow-raised">
          {[home, search, menu, account].map(({ to, label, icon }) => (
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
