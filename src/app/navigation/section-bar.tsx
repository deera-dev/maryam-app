import { Link } from '@tanstack/react-router'
import { type StaffBrand, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { appPages, type PageId } from './app-pages'
import { PaySideSwitch } from './pay-side-switch'
import { bothSides, hideOtherSide } from './pay-sides'
import { placeAt } from './sections'
import { useShownPath } from './shown-path'

const tabClasses =
  'flex min-h-11 items-center rounded-t-lg border-transparent border-b-[3px] font-semibold text-on-satin outline-none hover:border-on-satin/30 focus-visible:ring-[3px] focus-visible:ring-on-satin/70 aria-[current=page]:border-main aria-[current=page]:font-bold'

const ownActions: Partial<Record<PageId, PageId>> = {
  finishing: 'recordFinishingWork',
  finishingWork: 'recordFinishingWork',
  finishingBatches: 'handOverGoods',
  sales: 'sell',
  cashClosings: 'closeDrawer',
  deliveries: 'shipGoods',
  orders: 'newOrder',
  cash: 'recordCash',
}

export function sectionActions(brand: StaffBrand, path: string) {
  const place = placeAt(brand, path)
  if (!place || appPages[place.page].to !== path) return []
  const { page, group } = place
  if (!group.pages.includes(page)) return []
  return group.actions
    .filter((action) => action !== ownActions[page])
    .map((action) => ({ to: appPages[action].to, label: appPages[action].name }))
}

export function SectionBar() {
  const { brand } = useCurrentStaff()
  const pathname = useShownPath()
  const place = placeAt(brand, pathname)
  if (!place || appPages[place.page].to !== pathname) return null
  const { section, group } = place
  const here = group.pages.find((page) => page === place.page)
  const pages = hideOtherSide(group.pages, here)

  return (
    <>
      {here ? (
        <p className="max-w-xl font-medium sm:text-lg">{messages.page[here]}</p>
      ) : null}
      {pages.length > 1 ? (
        <nav aria-label={messages.menu.inside.replace('{section}', section.name)}>
          <ul className="flex flex-wrap gap-x-5 pb-2 sm:gap-x-7">
            {pages.map((page) => (
              <li key={page}>
                <Link
                  to={appPages[page].to}
                  activeOptions={{ exact: true, includeSearch: false }}
                  className={tabClasses}
                >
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
