import { useState } from 'react'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ScreenHeader } from '@/shared/screen-header'
import { FormField } from '@/shared/ui/form-field'
import { appPages } from './app-pages'
import { NavRow } from './nav-row'
import { type MenuSection, menuSections } from './sections'

function findPages(sections: MenuSection[], words: string) {
  return sections
    .flatMap(({ name: section, pages, actions }) =>
      [...pages, ...actions].map((id) => ({
        ...appPages[id],
        about: messages.page[id],
        section,
      })),
    )
    .filter((page) =>
      `${page.section} ${page.name} ${page.about}`.toLowerCase().includes(words),
    )
}

export function MenuPage() {
  const { brand } = useCurrentStaff()
  const [wanted, setWanted] = useState('')
  const words = wanted.trim().toLowerCase()
  const sections = menuSections(brand)
  const rows = words ? findPages(sections, words) : sections

  return (
    <div className="flex flex-col gap-5 pb-6">
      <ScreenHeader title={messages.nav.menu} />
      <FormField
        label={messages.menu.search}
        type="search"
        value={wanted}
        onChange={(event) => setWanted(event.target.value)}
      />
      {rows.length > 0 ? (
        <ul aria-label={messages.menu.list} className="panel p-3">
          {rows.map(({ to, icon, name, about }) => (
            <li key={to}>
              <NavRow to={to} icon={icon} name={name} about={about} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">{messages.menu.nothing}</p>
      )}
    </div>
  )
}
