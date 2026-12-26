import { Link } from '@tanstack/react-router'
import type { PageId } from './app-pages'
import type { MenuSection } from './sections'

const pillClasses =
  'press flex min-h-11 items-center rounded-full bg-wash px-4 font-semibold outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50'
const compactClasses =
  'press flex min-h-9 items-center rounded-lg font-semibold text-muted-foreground underline-offset-4 outline-none hover:text-primary hover:underline focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-[current=page]:text-primary aria-[current=page]:underline'

const listClasses = {
  pills: 'flex flex-wrap gap-2 pr-3 pt-0.5 pb-3 pl-17',
  compact: 'flex flex-wrap -mt-1.5 gap-x-4 pr-3 pb-1 pl-17',
  folded: 'flex flex-col',
}

type SectionLinksProps = {
  section: MenuSection
  here?: PageId | undefined
  look?: 'pills' | 'compact' | 'folded'
}

export function SectionLinks({ section, here, look = 'pills' }: SectionLinksProps) {
  if (section.links.length === 0) return null
  return (
    <ul className={listClasses[look]}>
      {section.links.map(({ id, to, name, pages }) => (
        <li key={id}>
          <Link
            to={to}
            activeOptions={{ exact: true }}
            className={look === 'pills' ? pillClasses : compactClasses}
            {...(here && pages.includes(here) ? { 'aria-current': 'page' } : {})}
          >
            {name}
          </Link>
        </li>
      ))}
    </ul>
  )
}
