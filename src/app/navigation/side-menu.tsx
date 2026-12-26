import { Link } from '@tanstack/react-router'
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { Icon } from '@/shared/icons/icon'
import { messages } from '@/shared/messages'
import { FoldedLabel } from './folded-label'
import { account, home, NavIcon, search } from './nav-items'
import { NavRow, navRowClasses } from './nav-row'
import { SectionLinks } from './section-links'
import { menuSections, type placeAt } from './sections'

const searchClasses =
  'press flex h-13 min-w-0 items-center gap-3 rounded-full border border-field-border bg-card font-semibold text-muted-foreground outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-[current=page]:text-primary'

type SideMenuProps = {
  place: ReturnType<typeof placeAt>
  isFolded: boolean
  onFold: (isFolded: boolean) => void
}

export function SideMenu({ place, isFolded, onFold }: SideMenuProps) {
  const { brand } = useCurrentStaff()
  const FoldIcon = isFolded ? PanelLeftOpen : PanelLeftClose
  const nameClasses = isFolded ? 'sr-only' : undefined

  return (
    <nav
      aria-label={messages.nav.side}
      className="panel hidden flex-col gap-1 self-start p-3 lg:mt-1 lg:mb-10 lg:flex print:hidden"
    >
      <div className={cn('mb-2 flex items-center gap-1.5', isFolded && 'flex-col')}>
        <div className={cn('group relative', isFolded ? 'order-2' : 'flex-1')}>
          <Link
            to={search.to}
            aria-keyshortcuts="Control+K"
            className={cn(searchClasses, isFolded ? 'w-13 justify-center' : 'px-4')}
          >
            <Icon name="search" className="size-6 text-primary" />
            <span className={isFolded ? 'sr-only' : 'flex-1'}>
              {messages.search.label}
            </span>
            <kbd aria-hidden className={isFolded ? 'hidden' : 'font-sans'}>
              {messages.search.keys}
            </kbd>
          </Link>
          {isFolded ? <FoldedLabel name={messages.search.label} /> : null}
        </div>
        <div className="group relative">
          <button
            type="button"
            aria-label={isFolded ? messages.nav.unfold : messages.nav.fold}
            aria-expanded={!isFolded}
            className="press flex size-12 shrink-0 items-center justify-center rounded-full text-primary outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50"
            onClick={() => onFold(!isFolded)}
          >
            <FoldIcon aria-hidden className="size-6" />
          </button>
          <FoldedLabel name={isFolded ? messages.nav.unfold : messages.nav.fold} />
        </div>
      </div>
      <ul>
        {[home, account].map(({ to, label, icon }) => (
          <li key={to} className="group relative">
            <Link
              to={to}
              className={cn(navRowClasses, 'group', isFolded && 'justify-center px-0')}
            >
              <NavIcon name={icon} className={isFolded ? 'size-6' : 'mx-1.5 size-6'} />
              <span className={nameClasses}>{label}</span>
            </Link>
            {isFolded ? <FoldedLabel name={label} /> : null}
          </li>
        ))}
      </ul>
      <ul aria-label={messages.menu.list}>
        {menuSections(brand).map((section) => (
          <li key={section.id} className="group relative">
            <NavRow
              to={section.to}
              icon={section.icon}
              name={section.name}
              about={section.about}
              isCurrent={section.id === place?.section.id}
              size={isFolded ? 'folded' : 'compact'}
            />
            {isFolded ? (
              <FoldedLabel name={section.name}>
                <SectionLinks section={section} here={place?.page} look="folded" />
              </FoldedLabel>
            ) : (
              <SectionLinks section={section} here={place?.page} look="compact" />
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
}
