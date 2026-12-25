import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { RecordRow, rowClasses } from '@/shared/records/record-row'
import { type PageLink, RoleOnly } from '@/shared/records/role-only'

const pages: (PageLink & { name: string })[] = [
  { to: '/settings/brand', name: messages.brandSettings.title },
  { to: '/settings/locations', name: messages.settings.locations },
  { to: '/settings/sizes', name: messages.settings.sizes },
  { to: '/settings/cash-accounts', name: messages.cashAccount.title },
  { to: '/settings/cutters', name: messages.cutter.title },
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
      <section className="flex flex-col gap-4 py-6">
        <h1 className="font-extrabold text-2xl">{messages.settings.title}</h1>
        <ul className="max-w-xl border-t">
          {pages.map(({ name, ...page }) => (
            <li key={name} className="border-b">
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
