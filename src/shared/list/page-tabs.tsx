import { Link } from '@tanstack/react-router'
import type { PageLink } from '@/shared/records/role-only'

type PageTabsProps = { label: string; tabs: (PageLink & { label: string })[] }

export function PageTabs({ label, tabs }: PageTabsProps) {
  return (
    <nav aria-label={label} className="sm:self-start">
      <ul className="flex gap-1 rounded-[2rem] bg-wash p-1.5">
        {tabs.map(({ label: text, ...page }) => (
          <li key={text} className="flex min-w-0 flex-1 sm:flex-none">
            <Link
              {...page}
              activeOptions={{ exact: true, includeSearch: false }}
              className="press flex min-h-13 min-w-0 flex-1 items-center justify-center rounded-full px-2 font-semibold text-muted-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 aria-[current=page]:bg-chosen aria-[current=page]:font-bold aria-[current=page]:text-on-chosen aria-[current=page]:shadow-card sm:px-6"
            >
              {text}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
