import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { ManagerOnly } from './manager-only'
import { rowClasses, SettingsRow } from './settings-row'

const pages = [
  { to: '/settings/brand', name: messages.brandSettings.title },
  { to: '/settings/locations', name: messages.settings.locations },
  { to: '/settings/sizes', name: messages.settings.sizes },
] as const

export function SettingsPage() {
  return (
    <ManagerOnly title={messages.settings.title}>
      <section className="flex flex-col gap-4 py-6">
        <h1 className="font-extrabold text-2xl">{messages.settings.title}</h1>
        <ul className="max-w-xl border-t">
          {pages.map(({ to, name }) => (
            <li key={to} className="border-b">
              <Link to={to} className={rowClasses}>
                <SettingsRow name={name} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </ManagerOnly>
  )
}
