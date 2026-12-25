import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { BackLink, type PageLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'

const pages: (PageLink & { name: string })[] = [
  { to: '/settings/brand', name: messages.brandSettings.title },
  { to: '/settings/locations', name: messages.settings.locations },
  { to: '/settings/sizes', name: messages.settings.sizes },
  { to: '/settings/cash-accounts', name: messages.cashAccount.title },
  { to: '/settings/cutters', name: messages.cutter.title },
  { to: '/settings/wage-rates', name: messages.wageRate.title },
  { to: '/settings/workshops', name: messages.workshop.title },
  { to: '/settings/reject-reasons', name: messages.rejectReason.title },
  {
    to: '/settings/names/$list',
    params: { list: 'fabric_types' },
    name: messages.fabricType.title,
  },
  {
    to: '/settings/names/$list',
    params: { list: 'colors' },
    name: messages.color.title,
  },
  {
    to: '/settings/names/$list',
    params: { list: 'supply_types' },
    name: messages.supplyType.title,
  },
]

export function SettingsPage() {
  return (
    <RoleOnly title={messages.settings.title}>
      <section className="flex flex-col gap-6 pb-6">
        <ScreenHeader
          title={messages.settings.title}
          back={<BackLink to="/menu">{messages.nav.menu}</BackLink>}
        />
        <ul className="panel max-w-xl overflow-hidden px-4">
          {pages.map(({ name, ...page }) => (
            <li key={name} className="border-b last:border-b-0">
              <Link {...page} className={rowClasses}>
                <RecordRow name={name} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </RoleOnly>
  )
}
