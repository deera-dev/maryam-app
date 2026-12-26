import { Link, useMatches } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { appPages, type PageId } from './app-pages'
import { PaySideSwitch } from './pay-side-switch'
import { bothSides, hideOtherSide } from './pay-sides'
import { placeAt } from './sections'

const linkClasses =
  'press flex min-h-11 items-center gap-1.5 rounded-full bg-card px-3.5 font-semibold text-foreground shadow-card outline-none sm:px-4 focus-visible:ring-[3px] focus-visible:ring-on-satin/70 aria-[current=page]:bg-main aria-[current=page]:text-on-main'

const buttonsBelow: Partial<Record<PageId, PageId>> = {
  finishing: 'recordFinishingWork',
  finishingWork: 'recordFinishingWork',
  finishingBatches: 'handOverGoods',
  sales: 'sell',
  cashClosings: 'closeDrawer',
  deliveries: 'shipGoods',
  orders: 'newOrder',
  cash: 'recordCash',
}

function actionsBeside(page: PageId | undefined, actions: PageId[]) {
  return actions.filter((action) => !page || action !== buttonsBelow[page])
}

export function SectionBar() {
  const { brand } = useCurrentStaff()
  const pathname = useMatches({ select: (matches) => matches.at(-1)?.pathname ?? '' })
  const place = placeAt(brand, pathname)
  if (!place || appPages[place.page].to !== pathname) return null
  const { section, group } = place
  const here = group.pages.find((page) => page === place.page)
  const links = [
    ...hideOtherSide(group.pages, here).map((page) => ({ page, isAction: false })),
    ...actionsBeside(here, group.actions).map((page) => ({ page, isAction: true })),
  ]

  return (
    <>
      {here ? (
        <p className="max-w-xl font-medium sm:text-lg">{messages.page[here]}</p>
      ) : null}
      {links.length > 1 ? (
        <nav aria-label={messages.menu.inside.replace('{section}', section.name)}>
          <ul className="flex flex-wrap gap-1.5 pt-1 pb-2 sm:gap-2">
            {links.map(({ page, isAction }) => (
              <li key={page}>
                <Link
                  to={appPages[page].to}
                  activeOptions={{ exact: true, includeSearch: false }}
                  className={linkClasses}
                >
                  {isAction ? <Plus aria-hidden className="size-4.5" /> : null}
                  {appPages[page].shortName ?? appPages[page].name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      {here ? <PaySideSwitch sides={bothSides(group.pages, here)} here={here} /> : null}
    </>
  )
}
