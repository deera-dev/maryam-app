import type { StaffBrand } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { appPages, mayOpen, type PageId } from './app-pages'
import { type LinkId, type SectionId, sections } from './section-pages'

export function menuSections(brand: StaffBrand) {
  const openOf = (pages: PageId[] = []) => pages.filter((page) => mayOpen(brand, page))

  return (Object.keys(sections) as SectionId[]).flatMap((id) => {
    const { icon, groups, links = {} } = sections[id]
    const open = groups
      .map(({ pages, actions }) => ({ pages: openOf(pages), actions: openOf(actions) }))
      .filter(({ pages }) => pages.length > 0)
    const first = open[0]?.pages[0]
    if (!first) return []
    const { to } = appPages[first]
    const openLinks = (Object.keys(links) as LinkId[]).flatMap((link) => {
      const pages = openOf(links[link])
      const [target] = pages
      if (!target) return []
      return { id: link, name: messages.menu.links[link], to: appPages[target].to, pages }
    })
    const isMerged = openLinks.some((link) => link.to !== to)
    return {
      id,
      icon,
      ...messages.section[id],
      to,
      groups: open,
      links: isMerged ? openLinks : [],
    }
  })
}

export type MenuSection = ReturnType<typeof menuSections>[number]
export type MenuLink = MenuSection['links'][number]

export function placeAt(brand: StaffBrand, path: string) {
  return menuSections(brand)
    .flatMap((section) =>
      section.groups.flatMap((group) =>
        [...group.pages, ...group.actions].map((page) => ({ section, group, page })),
      ),
    )
    .filter(({ page }) => {
      const { to } = appPages[page]
      return path === to || path.startsWith(`${to}/`)
    })
    .sort((one, other) => appPages[other.page].to.length - appPages[one.page].to.length)
    .at(0)
}
