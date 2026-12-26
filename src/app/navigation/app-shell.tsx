import { Link, useLocation } from '@tanstack/react-router'
import { BellLink } from '@/features/notifications/bell-link'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ActionsBesideProvider } from '@/shared/page-actions'
import { HeaderNoteProvider } from '@/shared/screen-header'
import { useSearchShortcut } from '../search/use-search-keys'
import { useLoadAhead } from './load-ahead'
import { account, home, menu, NavIcon, search } from './nav-items'
import { SectionBar, sectionActions } from './section-bar'
import { placeAt } from './sections'
import { useShownPath } from './shown-path'
import { SideMenu } from './side-menu'
import { SteadyPage } from './steady-page'
import { useSideMenu } from './use-side-menu'

const openClasses =
  'lg:grid-cols-[19rem_minmax(0,1fr)] lg:[--satin-start:calc(-21.5rem-var(--gutter))]'
const foldedClasses =
  'lg:grid-cols-[4.75rem_minmax(0,1fr)] lg:[--satin-start:calc(-7.25rem-var(--gutter))]'

export function AppShell() {
  const { brand } = useCurrentStaff()
  const { pathname } = useLocation()
  const place = placeAt(brand, pathname)
  const { isFolded, fold } = useSideMenu()
  const shownPath = useShownPath()
  useSearchShortcut()
  useLoadAhead()

  return (
    <div className={cn('lg:grid lg:gap-10', isFolded ? foldedClasses : openClasses)}>
      <SideMenu place={place} isFolded={isFolded} onFold={fold} />
      <div className="absolute top-0 right-(--gutter) flex h-16 items-center print:hidden">
        <BellLink />
      </div>
      <div
        className={cn(
          'pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-0',
          isFolded ? 'lg:max-w-[96rem]' : 'lg:max-w-5xl',
        )}
      >
        <ActionsBesideProvider value={sectionActions(brand, shownPath)}>
          <HeaderNoteProvider value={<SectionBar />}>
            <SteadyPage />
          </HeaderNoteProvider>
        </ActionsBesideProvider>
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
